from abc import ABC, abstractmethod
from dataclasses import dataclass
from pathlib import Path
from typing import Optional


# Domain exceptions for precise, sanitized HTTP mapping
class WhisperError(Exception):
    """Base exception for Whisper transcription failures."""

    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class WhisperConfigError(WhisperError):
    """Raised when server-side credentials are missing or unconfigured (maps to HTTP 503)."""

    def __init__(self, message: str = "Speech-to-text service is not configured (missing OPENAI_API_KEY)."):
        super().__init__(message, status_code=503)


class WhisperAuthError(WhisperError):
    """Raised when upstream authentication fails (maps to HTTP 502)."""

    def __init__(self, message: str = "Transcription provider authentication failed."):
        super().__init__(message, status_code=502)


class WhisperRateLimitError(WhisperError):
    """Raised when upstream rate limits are exhausted after retries (maps to HTTP 502)."""

    def __init__(self, message: str = "Transcription provider rate limit exceeded. Please try again later."):
        super().__init__(message, status_code=502)


class WhisperServerError(WhisperError):
    """Raised when upstream 5xx errors persist after retries (maps to HTTP 502)."""

    def __init__(self, message: str = "Transcription provider encountered a temporary error. Please try again."):
        super().__init__(message, status_code=502)


class WhisperTimeoutError(WhisperError):
    """Raised when upstream requests exceed timeout limits (maps to HTTP 504)."""

    def __init__(self, message: str = "Transcription provider request timed out."):
        super().__init__(message, status_code=504)


class WhisperInvalidAudioError(WhisperError):
    """Raised when the audio format is rejected by the provider (maps to HTTP 400)."""

    def __init__(self, message: str = "Audio file could not be processed by the transcription provider."):
        super().__init__(message, status_code=400)


class WhisperEmptyTranscriptError(WhisperError):
    """Raised when the transcript returns empty or silent text (maps to HTTP 400)."""

    def __init__(self, message: str = "No intelligible speech could be transcribed from the recording."):
        super().__init__(message, status_code=400)


@dataclass
class WhisperResult:
    """Internal domain model holding raw transcription output."""

    text: str
    language: str
    duration_seconds: float
    words_count: int


class BaseTranscriptionService(ABC):
    """Abstract base class defining the speech-to-text transcription service contract."""

    @abstractmethod
    async def transcribe_file(
        self,
        file_path: Path,
        mime_type: str,
        language: Optional[str] = None,
        prompt: Optional[str] = None,
    ) -> WhisperResult:
        """Transcribe an audio file from disk.

        Parameters
        ----------
        file_path : Path
            Verified local path to the audio recording.
        mime_type : str
            Validated MIME type of the audio container.
        language : Optional[str]
            Language code ('auto', 'en', 'hi', etc.). If 'auto' or None, provider auto-detects.
        prompt : Optional[str]
            Optional context hint string for Whisper vocabulary.

        Returns
        -------
        WhisperResult
            Domain object containing validated text, language, duration, and word count.
        """
        pass
