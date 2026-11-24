"""Local speech-to-text transcription service using faster-whisper.

Phase 8.3B.1 Subphase 3:
- Fully offline inference provider using CTranslate2 and INT8 quantization.
- Lazy model loading on first transcription request.
- Thread-safe, single-instance initialization.
- Concurrency limiting via asyncio.Semaphore with thread-safe cancellation protection.
- Strict isolation: zero network requests during inference or initialization.
"""

import asyncio
import logging
from pathlib import Path
import threading
from typing import Any, Dict, List, Optional

from app.core.config import settings
from app.services.base import (
    BaseTranscriptionService,
    WhisperConfigError,
    WhisperEmptyTranscriptError,
    WhisperError,
    WhisperInvalidAudioError,
    WhisperResult,
    WhisperServerError,
)

logger = logging.getLogger("quill_ai.local_whisper")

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


class LocalWhisperService(BaseTranscriptionService):
    """Offline speech-to-text service using faster-whisper and CTranslate2."""

    def __init__(
        self,
        model_name: Optional[str] = None,
        model_dir: Optional[Path] = None,
        device: Optional[str] = None,
        compute_type: Optional[str] = None,
        cpu_threads: Optional[int] = None,
        max_concurrent: Optional[int] = None,
    ):
        self.model_name = model_name or settings.whisper_local_model
        self.model_dir = model_dir or settings.whisper_local_model_path
        self.device = device or settings.whisper_local_device
        self.compute_type = compute_type or settings.whisper_local_compute_type
        self.cpu_threads = cpu_threads if cpu_threads is not None else settings.whisper_local_threads
        self.max_concurrent = max_concurrent if max_concurrent is not None else settings.whisper_local_max_concurrent

        # Lazy loading state
        self._model: Optional[Any] = None
        self._init_lock = asyncio.Lock()
        self._semaphore: Optional[asyncio.Semaphore] = None

    @property
    def is_model_loaded(self) -> bool:
        """Check whether the faster-whisper model is currently loaded in memory."""
        return self._model is not None

    def unload_model(self) -> None:
        """Unload model from memory (primarily for testing and memory reclamation)."""
        self._model = None

    def _get_semaphore(self) -> asyncio.Semaphore:
        """Obtain or lazily instantiate the concurrency semaphore on the active event loop."""
        if self._semaphore is None:
            self._semaphore = asyncio.Semaphore(self.max_concurrent)
        return self._semaphore

    def _resolve_model_path(self) -> Path:
        """Resolve the candidate physical model directory."""
        candidate = Path(self.model_name)
        if candidate.is_dir():
            return candidate.resolve()
        return (self.model_dir / self.model_name).resolve()

    def _load_model_sync(self) -> Any:
        """Synchronously verify assets and load the CTranslate2 WhisperModel.

        Must be executed in a worker thread to keep the event loop responsive.
        """
        model_path = self._resolve_model_path()

        if not model_path.exists() or not model_path.is_dir():
            logger.error("Local Whisper model directory not found: %s", model_path)
            raise WhisperConfigError(
                f"Local Whisper model '{self.model_name}' directory not found at '{model_path}'. "
                f"Please download the model before use: 'python -m app.utils.model_downloader --model {self.model_name}'."
            )

        # Verify physical model assets using model_downloader utility
        from app.utils.model_downloader import verify_model_assets

        is_valid, reason = verify_model_assets(model_path)
        if not is_valid:
            logger.error("Local Whisper model validation failed: %s", reason)
            raise WhisperConfigError(
                f"Local Whisper model '{self.model_name}' at '{model_path}' is invalid or corrupted: {reason}. "
                f"Please download a valid model: 'python -m app.utils.model_downloader --model {self.model_name} --force'."
            )

        try:
            from faster_whisper import WhisperModel  # type: ignore

            logger.info(
                "Initializing Local WhisperModel: model='%s', device='%s', compute_type='%s', cpu_threads=%d",
                self.model_name,
                self.device,
                self.compute_type,
                self.cpu_threads,
            )

            model = WhisperModel(
                model_size_or_path=str(model_path),
                device=self.device,
                compute_type=self.compute_type,
                cpu_threads=self.cpu_threads,
                num_workers=1,
                local_files_only=True,
            )
            return model
        except (WhisperError, asyncio.CancelledError):
            raise
        except ValueError as e:
            logger.error("Invalid configuration for Local WhisperModel: %s", e)
            raise WhisperConfigError(
                f"Failed to initialize Local Whisper model: invalid configuration (device='{self.device}', "
                f"compute_type='{self.compute_type}'): {e}"
            )
        except Exception as e:
            logger.error("Failed to initialize Local WhisperModel (%s): %s", type(e).__name__, e)
            raise WhisperConfigError(
                f"Failed to load Local Whisper model '{self.model_name}': {type(e).__name__}."
            )

    async def _ensure_model_loaded(self) -> Any:
        """Ensure the faster-whisper model is initialized safely, lazily, and once."""
        if self._model is not None:
            return self._model

        async with self._init_lock:
            if self._model is not None:
                return self._model

            # Execute model loading in a worker thread to keep the asyncio event loop responsive
            model = await asyncio.to_thread(self._load_model_sync)
            self._model = model
            return self._model

    def _transcribe_sync(
        self,
        model: Any,
        file_path: Path,
        mime_type: str,
        target_lang: Optional[str],
        prompt: Optional[str],
    ) -> WhisperResult:
        """Execute synchronous faster-whisper inference in a dedicated worker thread."""
        if not file_path.is_file():
            raise WhisperError(f"Audio file '{file_path.name}' does not exist.", status_code=404)

        try:
            file_size = file_path.stat().st_size
        except OSError:
            raise WhisperError("Failed to read audio file from disk.", status_code=500)

        if file_size == 0:
            raise WhisperInvalidAudioError("Audio file is empty.")

        clean_prompt = prompt.strip() if (prompt and prompt.strip()) else None

        try:
            segments, info = model.transcribe(
                audio=str(file_path),
                language=target_lang,
                initial_prompt=clean_prompt,
                beam_size=5,
                word_timestamps=False,
            )

            # Consume segments generator
            text_chunks: List[str] = []
            for seg in segments:
                if seg.text:
                    text_chunks.append(seg.text.strip())

            raw_text = " ".join(text_chunks).strip()
        except (WhisperError, asyncio.CancelledError):
            raise
        except Exception as e:
            err_msg = str(e).lower()
            logger.warning("Local Whisper inference failed: %s (%s)", type(e).__name__, err_msg)
            if any(term in err_msg for term in ("audio", "format", "ffmpeg", "stream", "decode", "header")):
                raise WhisperInvalidAudioError(
                    "Audio file could not be processed by the local transcription provider."
                ) from None
            raise WhisperServerError(
                "Local transcription provider encountered an error during inference."
            ) from None

        if not raw_text:
            raise WhisperEmptyTranscriptError()

        # Language extraction and normalization
        raw_lang = getattr(info, "language", None)
        if raw_lang:
            lang_str = str(raw_lang).strip().lower()
            detected_language = LANGUAGE_NORMALIZATION.get(lang_str, lang_str)
        elif target_lang:
            detected_language = target_lang
        else:
            detected_language = "unknown"

        duration = float(getattr(info, "duration", 0.0) or 0.0)
        words_count = len(raw_text.split())

        logger.info(
            "Local transcription completed successfully: words=%d, duration=%.2fs, language=%s",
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

    async def transcribe_file(
        self,
        file_path: Path,
        mime_type: str,
        language: Optional[str] = None,
        prompt: Optional[str] = None,
    ) -> WhisperResult:
        """Transcribe an audio file using the local faster-whisper engine."""
        # 1. Normalize language code
        target_lang: Optional[str] = None
        if language and language.strip().lower() != "auto":
            clean_lang = language.strip().lower()
            target_lang = LANGUAGE_NORMALIZATION.get(clean_lang, clean_lang)

        # 2. Ensure model is loaded (thread-safe, lazy, non-blocking)
        model = await self._ensure_model_loaded()

        # 3. Concurrency management and thread-safe cancellation lifecycle
        sem = self._get_semaphore()
        await sem.acquire()

        loop = asyncio.get_running_loop()
        slot_released = threading.Event()

        def release_slot() -> None:
            if not slot_released.is_set():
                slot_released.set()
                try:
                    loop.call_soon_threadsafe(sem.release)
                except RuntimeError:
                    pass

        def thread_worker() -> WhisperResult:
            try:
                return self._transcribe_sync(
                    model=model,
                    file_path=file_path,
                    mime_type=mime_type,
                    target_lang=target_lang,
                    prompt=prompt,
                )
            finally:
                release_slot()

        fut: Optional[asyncio.Future] = None
        try:
            fut = loop.run_in_executor(None, thread_worker)
            return await fut
        except asyncio.CancelledError:
            logger.info(
                "Local Whisper transcription task was cancelled. Concurrency slot retained until worker thread finishes."
            )
            raise
        except BaseException:
            if fut is None:
                release_slot()
            raise


# Global singleton instance for injection
local_whisper_service = LocalWhisperService()

__all__ = [
    "LocalWhisperService",
    "local_whisper_service",
    "LANGUAGE_NORMALIZATION",
]
