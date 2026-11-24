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

logger = logging.getLogger("quill_ai.openai_whisper")

WHISPER_API_URL = "https://api.openai.com/v1/audio/transcriptions"


class OpenAIWhisperService(BaseTranscriptionService):
    """Stateless speech-to-text transcription service using OpenAI Whisper API."""

    def __init__(
        self,
        api_url: str = WHISPER_API_URL,
        model: Optional[str] = None,
        timeout_seconds: Optional[float] = None,
    ):
        self.api_url = api_url
        self.model = model or settings.whisper_model
        self.timeout_seconds = timeout_seconds or settings.whisper_timeout

    async def transcribe_file(
        self,
        file_path: Path,
        mime_type: str,
        language: Optional[str] = None,
        prompt: Optional[str] = None,
    ) -> WhisperResult:
        """Transcribe an audio file from disk with controlled retries and error sanitization.

        Parameters
        ----------
        file_path : Path
            Verified local path to the audio recording.
        mime_type : str
            Validated MIME type of the audio container.
        language : Optional[str]
            Language code ('auto', 'en', 'hi'). If 'auto' or None, omitted from request.
        prompt : Optional[str]
            Optional context hint string for Whisper vocabulary.

        Returns
        -------
        WhisperResult
            Domain object containing validated text, language, duration, and word count.
        """
        api_key = settings.openai_api_key
        if not api_key or not api_key.strip():
            logger.warning("Transcription requested but OPENAI_API_KEY is not configured.")
            raise WhisperConfigError()

        # Read binary audio safely into memory for multipart transmission
        try:
            with open(file_path, "rb") as f:
                audio_bytes = f.read()
        except OSError:
            raise WhisperError("Failed to read audio file from disk.", status_code=500)

        # Build multipart payload and fields
        # Note: Do not send 'auto' as language to OpenAI; omit the field to enable auto-detection
        data_fields: Dict[str, str] = {
            "model": self.model,
            "response_format": "verbose_json",
            "temperature": "0.0",
        }

        if language and language.strip().lower() != "auto":
            data_fields["language"] = language.strip().lower()

        if prompt and prompt.strip():
            data_fields["prompt"] = prompt.strip()

        headers = {
            "Authorization": f"Bearer {api_key.strip()}",
        }

        files = {
            "file": (file_path.name, audio_bytes, mime_type),
        }

        # Configure HTTPX client with explicit timeouts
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

        # Safe parsing of response fields
        raw_text = str(result_data.get("text") or "").strip()
        if not raw_text:
            raise WhisperEmptyTranscriptError()

        # Extract language with safe fallbacks
        detected_language = result_data.get("language")
        if not detected_language or str(detected_language).lower() in ("null", "none", "unknown"):
            if language and language.strip().lower() != "auto":
                detected_language = language.strip().lower()
            else:
                detected_language = "unknown"
        else:
            detected_language = str(detected_language).lower()

        duration = float(result_data.get("duration") or 0.0)
        words_count = len(raw_text.split())

        # Log only operational metadata — zero transcript, key, or payload data
        logger.info(
            "Transcription completed successfully: words=%d, duration=%.2fs, language=%s",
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
        """Execute HTTP request enforcing the strict Phase 8.3 retry policy."""
        max_429_retries = 2
        max_5xx_retries = 2
        max_connect_timeout_retries = 1

        attempts_429 = 0
        attempts_5xx = 0
        attempts_connect_timeout = 0

        while True:
            try:
                response = await client.post(url, headers=headers, data=data, files=files)

                # Check HTTP status code
                status = response.status_code

                if status == 200:
                    try:
                        return response.json()
                    except Exception:
                        raise WhisperError("Invalid JSON received from transcription provider.", status_code=502)

                # 401 Unauthorized: Never retry
                if status == 401:
                    logger.warning("Whisper API authentication failed (HTTP 401).")
                    raise WhisperAuthError()

                # 400 or 415: Client or format rejection: Never retry
                if status in (400, 415):
                    logger.warning("Whisper API rejected audio input with HTTP %d.", status)
                    raise WhisperInvalidAudioError()

                # 429 Too Many Requests: Limited retry with exponential backoff & Retry-After
                if status == 429:
                    attempts_429 += 1
                    if attempts_429 > max_429_retries:
                        logger.warning("Whisper rate limit retries exhausted (HTTP 429).")
                        raise WhisperRateLimitError()

                    # Check Retry-After header
                    retry_after_header = response.headers.get("Retry-After")
                    delay = 1.0 if attempts_429 == 1 else 2.0

                    if retry_after_header:
                        try:
                            parsed_after = float(retry_after_header)
                            delay = min(parsed_after, 10.0)
                        except ValueError:
                            pass

                    logger.info("Whisper rate limited (429). Backing off for %.2fs (attempt %d).", delay, attempts_429)
                    await asyncio.sleep(delay)
                    continue

                # 5xx Server Errors: Limited retry with exponential backoff and jitter
                if 500 <= status < 600:
                    attempts_5xx += 1
                    if attempts_5xx > max_5xx_retries:
                        logger.warning("Whisper upstream 5xx retries exhausted (HTTP %d).", status)
                        raise WhisperServerError()

                    base_backoff = 1.0 if attempts_5xx == 1 else 2.0
                    jitter = base_backoff * (1.0 + random.uniform(0.0, 0.2))
                    delay = min(jitter, 10.0)

                    logger.info("Whisper server error (%d). Retrying in %.2fs (attempt %d).", status, delay, attempts_5xx)
                    await asyncio.sleep(delay)
                    continue

                # Any other unexpected non-200 status code
                logger.warning("Whisper API unexpected status code: %d.", status)
                raise WhisperError(f"Transcription provider returned status {status}.", status_code=502)

            except httpx.ConnectTimeout:
                attempts_connect_timeout += 1
                if attempts_connect_timeout > max_connect_timeout_retries:
                    logger.warning("Whisper connection timeout retries exhausted.")
                    raise WhisperTimeoutError("Connection to transcription provider timed out.")
                logger.info("Whisper connect timeout. Retrying in 1.0s (attempt %d).", attempts_connect_timeout)
                await asyncio.sleep(1.0)
                continue

            except httpx.ReadTimeout:
                # Read timeout: strictly no retry to prevent duplicate upstream billing/processing
                logger.warning("Whisper read timeout exceeded (no retry).")
                raise WhisperTimeoutError("Transcription provider read timed out.")

            except httpx.TimeoutException:
                logger.warning("Whisper generic timeout exceeded.")
                raise WhisperTimeoutError()

            except (WhisperError, asyncio.CancelledError):
                raise

            except Exception as e:
                # Sanitize any unexpected HTTP transport error
                logger.warning("Unexpected transport error during transcription: %s", type(e).__name__)
                raise WhisperError("A network transport error occurred communicating with transcription provider.") from None


# Global singleton instance for injection
openai_whisper_service = OpenAIWhisperService()

__all__ = [
    "WHISPER_API_URL",
    "OpenAIWhisperService",
    "openai_whisper_service",
]
