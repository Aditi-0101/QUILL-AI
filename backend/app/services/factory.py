import logging
from typing import Optional

from app.core.config import settings
from app.services.base import BaseTranscriptionService, WhisperConfigError
from app.services.groq_whisper import groq_whisper_service
from app.services.local_whisper import local_whisper_service
from app.services.openai_whisper import openai_whisper_service

logger = logging.getLogger("quill_ai.services.factory")


def get_transcription_service(provider: Optional[str] = None) -> BaseTranscriptionService:
    """Resolve and return the speech-to-text transcription service provider.

    Parameters
    ----------
    provider : Optional[str]
        Explicit provider override ('groq', 'openai', 'local').
        If None, defaults to settings.transcription_provider.

    Returns
    -------
    BaseTranscriptionService
        Instantiated transcription service implementation.

    Raises
    ------
    WhisperConfigError
        If an unconfigured or unsupported provider is requested.
    """
    target_provider = (provider or settings.transcription_provider).strip().lower()

    if target_provider == "groq":
        return groq_whisper_service

    if target_provider == "openai":
        return openai_whisper_service

    if target_provider == "local":
        return local_whisper_service

    raise WhisperConfigError(
        f"Unsupported transcription provider: '{target_provider}'. "
        "Supported providers are: 'groq', 'local', 'openai'."
    )


__all__ = ["get_transcription_service"]
