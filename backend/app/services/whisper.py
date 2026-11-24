"""Speech-to-text service module providing backward-compatible exports.

All core types and services are maintained here to prevent breaking any existing callers.
"""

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
from app.services.openai_whisper import (
    WHISPER_API_URL,
    OpenAIWhisperService,
    openai_whisper_service,
)

# Backward-compatibility aliases
WhisperService = OpenAIWhisperService
whisper_service = openai_whisper_service

__all__ = [
    "WHISPER_API_URL",
    "BaseTranscriptionService",
    "WhisperResult",
    "WhisperError",
    "WhisperConfigError",
    "WhisperAuthError",
    "WhisperRateLimitError",
    "WhisperServerError",
    "WhisperTimeoutError",
    "WhisperInvalidAudioError",
    "WhisperEmptyTranscriptError",
    "WhisperService",
    "whisper_service",
    "OpenAIWhisperService",
    "openai_whisper_service",
]
