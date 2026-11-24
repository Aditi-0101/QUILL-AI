import asyncio
import logging
import random
from pathlib import Path
from typing import Any, Dict, Optional

import httpx

from app.core.config import settings
from app.services.base import (
    BaseTranscriptionService,
    WhisperAuthError,
    WhisperConfigError,
    WhisperEmptyTranscriptError,
    WhisperError,
    WhisperInvalidAudioError,
    WhisperRateLimitError,
    WhisperResult,
    WhisperServerError,
    WhisperTimeoutError,
)

logger = logging.getLogger("quill_ai.groq_whisper")

GROQ_DEFAULT_API_URL = "https://api.groq.com/openai/v1/audio/transcriptions"

# Canonical language normalization mapping
LANGUAGE_NORMALIZATION: Dict[str, str] = {
    "english": "en",
    "en": "en",
    "hindi": "hi",
    "hi": "hi",
    "spanish": "es",
    "es": "es",
    "french": "fr",
    "fr": "fr",
    "german": "de",
    "de": "de",
}

# Whisper canonical special token IDs for multilingual validation
WHISPER_SPECIAL_TOKENS = {
    "<|endoftext|>": 50257,
    "<|startoftranscript|>": 50258,
    "<|en|>": 50259,
    "<|hi|>": 50276,
    "<|transcribe|>": 50359,
}


class GroqWhisperService(BaseTranscriptionService):
    """Stateless speech-to-text transcription service using Groq Cloud API."""

    def __init__(
        self,
        api_url: Optional[str] = None,
        model: Optional[str] = None,
        timeout_seconds: Optional[float] = None,
    ):
        self.api_url = api_url or settings.groq_api_url
        self.model = model or settings.groq_whisper_model
        self.timeout_seconds = timeout_seconds or settings.groq_timeout
        self._tokenizer: Optional[Any] = None
        self._tokenizer_verified: bool = False
        self._init_tokenizer()

    def _init_tokenizer(self) -> None:
        """Attempt to load and verify the Hugging Face Whisper tokenizer."""
        try:
            from tokenizers import Tokenizer  # type: ignore

            # Strategy A: Check local model storage if assets exist
            local_model_dir = settings.whisper_local_model_path / "base"
            tokenizer_path = local_model_dir / "tokenizer.json"

            tokenizer_inst: Optional[Tokenizer] = None
            if tokenizer_path.is_file():
                try:
                    tokenizer_inst = Tokenizer.from_file(str(tokenizer_path))
                except Exception:
                    tokenizer_inst = None

            # Strategy B: Load pretrained Whisper tokenizer
            if tokenizer_inst is None:
                try:
                    tokenizer_inst = Tokenizer.from_pretrained("openai/whisper-large-v3-turbo")
                except Exception:
                    tokenizer_inst = None

            if tokenizer_inst is not None:
                # Execute 3-point compatibility verification
                if self._verify_tokenizer_compatibility(tokenizer_inst):
                    self._tokenizer = tokenizer_inst
                    self._tokenizer_verified = True
                    logger.info("GroqWhisperService: Tokenizer verified and active.")
                else:
                    logger.warning("GroqWhisperService: Tokenizer compatibility check failed.")
                    self._tokenizer = None
                    self._tokenizer_verified = False
            else:
                self._tokenizer = None
                self._tokenizer_verified = False
        except Exception as e:
            logger.debug("GroqWhisperService: Tokenizer initialization skipped (%s).", type(e).__name__)
            self._tokenizer = None
            self._tokenizer_verified = False

    @staticmethod
    def _verify_tokenizer_compatibility(tok: Any) -> bool:
        """Verify that the loaded tokenizer matches multilingual Whisper specifications."""
        try:
            vocab_size = tok.get_vocab_size()
            if vocab_size < 51865:
                return False

            # Check special token markers
            vocab = tok.get_vocab()
            for token_str, expected_id in WHISPER_SPECIAL_TOKENS.items():
                if vocab.get(token_str) != expected_id:
                    return False

            # Check encoding sanity for Latin and Devanagari text
            ids_latin = tok.encode("Hello world", add_special_tokens=False).ids
            ids_devanagari = tok.encode("नमस्ते संसार", add_special_tokens=False).ids

            return len(ids_latin) > 0 and len(ids_devanagari) > 0
        except Exception:
            return False

    def verify_and_truncate_prompt(self, prompt: Optional[str]) -> Optional[str]:
        """Safely verify and constrain prompt to adhere strictly to the 224-token ceiling."""
        if not prompt or not prompt.strip():
            return None

        clean = prompt.strip()

        # Branch 1: Verified Tokenizer is active
        if self._tokenizer_verified and self._tokenizer is not None:
            try:
                encoded = self._tokenizer.encode(clean, add_special_tokens=False)
                token_ids = encoded.ids

                if len(token_ids) <= 224:
                    return clean

                # Retain first 200 token IDs
                truncated_ids = token_ids[:200]
                truncated_text = self._tokenizer.decode(truncated_ids).strip()

                # Re-encode and verify final token count is at most 224
                re_encoded_ids = self._tokenizer.encode(truncated_text, add_special_tokens=False).ids
                if 0 < len(re_encoded_ids) <= 224:
                    logger.info(
                        "Groq prompt safely truncated from %d to %d tokens.",
                        len(token_ids),
                        len(re_encoded_ids),
                    )
                    return truncated_text

                # If re-encoding exceeded 224 due to BPE re-merging or decoding failed: omit prompt
                logger.warning("Groq prompt re-encoding token count check failed. Omitted prompt.")
                return None
            except Exception as e:
                logger.warning("Tokenizer encode-decode-reencode failed (%s). Omitted prompt.", type(e).__name__)
                return None

        # Branch 2: Tokenizer is unverified or unavailable
        # Mandatory safe omission: Character count must never be treated as token count.
        is_pure_ascii = all(ord(c) < 128 for c in clean)
        if not is_pure_ascii:
            logger.warning(
                "Tokenizer unverified; non-ASCII/Devanagari prompt omitted to guarantee zero token overflow."
            )
            return None

        # Pure ASCII heuristic: 60 chars / 12 words is conservatively far below 224 tokens
        words = clean.split()
        if len(clean) <= 60 and len(words) <= 12:
            return clean

        logger.warning(
            "Tokenizer unverified; ASCII prompt exceeds conservative heuristic (length=%d, words=%d). Omitted.",
            len(clean),
            len(words),
        )
        return None

    async def transcribe_file(
        self,
        file_path: Path,
        mime_type: str,
        language: Optional[str] = None,
        prompt: Optional[str] = None,
    ) -> WhisperResult:
        """Transcribe an audio file using Groq Cloud API with bounded retries and token safety."""
        api_key = settings.groq_api_key
        if not api_key or not api_key.strip():
            logger.warning("Transcription requested on Groq provider, but GROQ_API_KEY is not configured.")
            raise WhisperConfigError("Speech-to-text service is not configured (missing GROQ_API_KEY).")

        # Read binary audio safely into memory
        try:
            with open(file_path, "rb") as f:
                audio_bytes = f.read()
        except OSError:
            raise WhisperError("Failed to read audio file from disk.", status_code=500)

        # Check payload size (Groq limit: 25 MB)
        if len(audio_bytes) > settings.max_upload_size_bytes:
            raise WhisperInvalidAudioError("Audio file exceeds maximum allowed payload limit (25 MB).")

        # Verify and clamp prompt
        safe_prompt = self.verify_and_truncate_prompt(prompt)

        # Build multipart payload
        data_fields: Dict[str, str] = {
            "model": self.model,
            "response_format": "verbose_json",
            "temperature": "0.0",
        }

        if language and language.strip().lower() != "auto":
            data_fields["language"] = language.strip().lower()

        if safe_prompt:
            data_fields["prompt"] = safe_prompt

        headers = {
            "Authorization": f"Bearer {api_key.strip()}",
        }

        files = {
            "file": (file_path.name, audio_bytes, mime_type),
        }

        timeout_config = httpx.Timeout(
            connect=5.0,
            read=self.timeout_seconds,
            write=30.0,
            pool=5.0,
        )

        async with httpx.AsyncClient(timeout=timeout_config) as client:
            result_data = await self._execute_with_retry(
                client=client,
                url=self.api_url,
                headers=headers,
                data=data_fields,
                files=files,
            )

        # Safe parsing of response
        raw_text = str(result_data.get("text") or "").strip()
        if not raw_text:
            raise WhisperEmptyTranscriptError()

        # Language extraction and normalization
        raw_lang = str(result_data.get("language") or "").strip().lower()
        if raw_lang in LANGUAGE_NORMALIZATION:
            detected_language = LANGUAGE_NORMALIZATION[raw_lang]
        elif raw_lang and raw_lang not in ("null", "none", "unknown"):
            detected_language = raw_lang
        else:
            if language and language.strip().lower() != "auto":
                detected_language = language.strip().lower()
            else:
                detected_language = "unknown"

        duration = float(result_data.get("duration") or 0.0)
        words_count = len(raw_text.split())

        # Log only operational metadata — zero secrets or transcript bodies
        logger.info(
            "Groq transcription completed: words=%d, duration=%.2fs, language=%s",
            words_count,
            duration,
            detected_language,
        )

        return WhisperResult(
            text=raw_text,
            language=detected_language,
            duration_seconds=duration,
            words_count=words_count,
        )

    async def _execute_with_retry(
        self,
        client: httpx.AsyncClient,
        url: str,
        headers: Dict[str, str],
        data: Dict[str, str],
        files: Dict[str, Any],
    ) -> Dict[str, Any]:
        """Execute HTTP request enforcing the strict bounded retry policy for cloud STT."""
        max_429_retries = 2
        max_5xx_retries = 2
        max_connect_timeout_retries = 1

        attempts_429 = 0
        attempts_5xx = 0
        attempts_connect_timeout = 0

        while True:
            try:
                response = await client.post(url, headers=headers, data=data, files=files)
                status = response.status_code

                if status == 200:
                    try:
                        return response.json()
                    except Exception:
                        raise WhisperError("Invalid JSON received from Groq transcription provider.", status_code=502)

                # 401 Unauthorized: Never retry
                if status == 401:
                    logger.warning("Groq API authentication failed (HTTP 401).")
                    raise WhisperAuthError("Groq API authentication failed. Please verify GROQ_API_KEY.")

                # 413 Payload Too Large: Never retry
                if status == 413:
                    logger.warning("Groq API rejected request with 413 Payload Too Large.")
                    raise WhisperInvalidAudioError("Audio file exceeds Groq 25 MB payload limit.")

                # 400 or 415: Client or format rejection: Never retry
                if status in (400, 415):
                    err_msg = "Audio file could not be processed by Groq."
                    try:
                        err_body = response.json()
                        err_text = str(err_body.get("error", {}).get("message", "")).lower()
                        if "prompt" in err_text or "context" in err_text:
                            err_msg = "Transcription prompt exceeded provider context limit. Please shorten prompt."
                    except Exception:
                        pass

                    logger.warning("Groq API rejected input with HTTP %d.", status)
                    raise WhisperInvalidAudioError(err_msg)

                # 429 Too Many Requests: Limited retry with Retry-After
                if status == 429:
                    attempts_429 += 1
                    if attempts_429 > max_429_retries:
                        logger.warning("Groq rate limit retries exhausted (HTTP 429).")
                        raise WhisperRateLimitError("Groq transcription rate limit exceeded. Please try again later.")

                    retry_after_header = response.headers.get("Retry-After")
                    delay = 1.0 if attempts_429 == 1 else 2.0

                    if retry_after_header:
                        try:
                            parsed_after = float(retry_after_header)
                            delay = min(parsed_after, 10.0)
                        except ValueError:
                            pass

                    logger.info("Groq rate limited (429). Backing off for %.2fs (attempt %d).", delay, attempts_429)
                    await asyncio.sleep(delay)
                    continue

                # 5xx Server Errors: Limited retry with exponential backoff and jitter
                if 500 <= status < 600:
                    attempts_5xx += 1
                    if attempts_5xx > max_5xx_retries:
                        logger.warning("Groq upstream 5xx retries exhausted (HTTP %d).", status)
                        raise WhisperServerError("Groq transcription provider encountered a temporary error. Please try again.")

                    base_backoff = 1.0 if attempts_5xx == 1 else 2.0
                    jitter = base_backoff * (1.0 + random.uniform(0.0, 0.2))
                    delay = min(jitter, 10.0)

                    logger.info("Groq server error (%d). Retrying in %.2fs (attempt %d).", status, delay, attempts_5xx)
                    await asyncio.sleep(delay)
                    continue

                # Unexpected status codes
                logger.warning("Groq API unexpected status code: %d.", status)
                raise WhisperError(f"Transcription provider returned status {status}.", status_code=502)

            except httpx.ConnectTimeout:
                attempts_connect_timeout += 1
                if attempts_connect_timeout > max_connect_timeout_retries:
                    logger.warning("Groq connection timeout retries exhausted.")
                    raise WhisperTimeoutError("Connection to Groq API timed out.")
                logger.info("Groq connect timeout. Retrying in 1.0s (attempt %d).", attempts_connect_timeout)
                await asyncio.sleep(1.0)
                continue

            except httpx.ReadTimeout:
                # Read timeout: strictly no retry to prevent duplicate billing
                logger.warning("Groq read timeout exceeded (strictly no retry).")
                raise WhisperTimeoutError("Groq API read timed out.")

            except httpx.TimeoutException:
                logger.warning("Groq generic timeout exceeded.")
                raise WhisperTimeoutError("Groq API request timed out.")

            except (WhisperError, asyncio.CancelledError):
                raise

            except Exception as e:
                logger.warning("Unexpected transport error during Groq transcription: %s", type(e).__name__)
                raise WhisperError("A network transport error occurred communicating with Groq transcription provider.") from None


# Global singleton instance for injection
groq_whisper_service = GroqWhisperService()

__all__ = [
    "GROQ_DEFAULT_API_URL",
    "LANGUAGE_NORMALIZATION",
    "GroqWhisperService",
    "groq_whisper_service",
]
