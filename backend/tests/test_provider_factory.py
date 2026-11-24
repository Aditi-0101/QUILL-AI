from pathlib import Path
from uuid import uuid4
import pytest
from pydantic import ValidationError
from fastapi.testclient import TestClient

from app.core.config import Settings, settings
from app.main import app
from app.services.base import (
    BaseTranscriptionService,
    WhisperConfigError,
    WhisperResult,
)
from app.services.factory import get_transcription_service
from app.services.groq_whisper import (
    GroqWhisperService,
    groq_whisper_service,
)
from app.services.local_whisper import (
    LocalWhisperService,
    local_whisper_service,
)
from app.services.openai_whisper import (
    WHISPER_API_URL,
    OpenAIWhisperService,
    openai_whisper_service,
)
from app.services.whisper import (
    WhisperService,
    whisper_service,
)

client = TestClient(app)

SAMPLE_WEBM_BYTES = b"\x1a\x45\xdf\xa3\x9f\x42\x86\x81\x01\x42\xf7\x81\x01\x42\xf2\x81\x04\x42\xf3\x81\x08\x42\x82\x84webm" + (b"\x00" * 64)


def test_base_transcription_service_cannot_be_instantiated():
    """Verify BaseTranscriptionService is abstract and cannot be directly instantiated."""
    with pytest.raises(TypeError):
        BaseTranscriptionService()  # type: ignore


def test_factory_returns_openai_singleton_by_default(monkeypatch: pytest.MonkeyPatch):
    """Verify get_transcription_service() returns OpenAIWhisperService singleton when provider is openai."""
    monkeypatch.setattr(settings, "transcription_provider", "openai")
    service = get_transcription_service()
    assert isinstance(service, BaseTranscriptionService)
    assert isinstance(service, OpenAIWhisperService)
    assert service is openai_whisper_service


def test_factory_accepts_case_insensitive_openai_override():
    """Verify get_transcription_service('OPENAI') returns openai service regardless of casing."""
    service = get_transcription_service("OPENAI")
    assert service is openai_whisper_service


def test_factory_returns_groq_singleton_by_default(monkeypatch: pytest.MonkeyPatch):
    """Verify get_transcription_service() returns GroqWhisperService singleton when default provider is groq."""
    monkeypatch.setattr(settings, "transcription_provider", "groq")
    service = get_transcription_service()
    assert isinstance(service, BaseTranscriptionService)
    assert isinstance(service, GroqWhisperService)
    assert service is groq_whisper_service


def test_factory_accepts_case_insensitive_groq_override():
    """Verify get_transcription_service('GROQ') returns Groq service regardless of casing."""
    service = get_transcription_service("GROQ")
    assert service is groq_whisper_service


def test_factory_returns_local_singleton_when_configured(monkeypatch: pytest.MonkeyPatch):
    """Verify get_transcription_service() returns the Local singleton when configured."""
    monkeypatch.setattr(settings, "transcription_provider", "local")
    service = get_transcription_service()
    assert isinstance(service, LocalWhisperService)
    assert service is local_whisper_service


def test_factory_accepts_case_insensitive_local_override():
    """Verify get_transcription_service('LOCAL') returns Local service regardless of casing."""
    service = get_transcription_service("LOCAL")
    assert isinstance(service, LocalWhisperService)
    assert service is local_whisper_service


def test_factory_raises_error_for_unsupported_provider():
    """Verify requesting an unsupported provider string raises WhisperConfigError."""
    with pytest.raises(WhisperConfigError) as exc_info:
        get_transcription_service("unsupported_engine")

    assert exc_info.value.status_code == 503
    assert "Unsupported transcription provider: 'unsupported_engine'" in exc_info.value.message


def test_backward_compatible_whisper_module_exports():
    """Verify app.services.whisper retains full symbol and instance compatibility."""
    assert WhisperService is OpenAIWhisperService
    assert whisper_service is openai_whisper_service
    assert isinstance(whisper_service, BaseTranscriptionService)
    assert WHISPER_API_URL == "https://api.openai.com/v1/audio/transcriptions"


def test_settings_validation_allowed_providers():
    """Verify Settings rejects invalid providers and normalizes valid ones."""
    s1 = Settings(transcription_provider="OPENAI")
    assert s1.transcription_provider == "openai"

    s2 = Settings(transcription_provider="local")
    assert s2.transcription_provider == "local"

    s3 = Settings(transcription_provider="GROQ")
    assert s3.transcription_provider == "groq"

    with pytest.raises(ValidationError):
        Settings(transcription_provider="google_cloud")


def test_settings_validation_allowed_three_providers():
    """Verify settings validation strictly enforces the three-provider allowed set."""
    for p in ["groq", "local", "openai"]:
        s = Settings(transcription_provider=p)
        assert s.transcription_provider == p

    with pytest.raises(ValidationError):
        Settings(transcription_provider="deepgram")

    with pytest.raises(ValidationError):
        Settings(transcription_provider="aws_transcribe")


def test_settings_validation_threads_positive():
    """Verify Settings enforces positive integer for whisper_local_threads."""
    s = Settings(whisper_local_threads=4)
    assert s.whisper_local_threads == 4

    with pytest.raises(ValidationError):
        Settings(whisper_local_threads=0)

    with pytest.raises(ValidationError):
        Settings(whisper_local_threads=-2)


def test_settings_validation_max_concurrent_positive():
    """Verify Settings enforces at least 1 for whisper_local_max_concurrent."""
    s = Settings(whisper_local_max_concurrent=2)
    assert s.whisper_local_max_concurrent == 2

    with pytest.raises(ValidationError):
        Settings(whisper_local_max_concurrent=0)


def test_settings_validation_non_empty_strings():
    """Verify Settings rejects blank strings for local whisper and groq configuration."""
    with pytest.raises(ValidationError):
        Settings(whisper_local_model="   ")

    with pytest.raises(ValidationError):
        Settings(whisper_local_compute_type="")

    with pytest.raises(ValidationError):
        Settings(whisper_local_device=" ")

    with pytest.raises(ValidationError):
        Settings(groq_whisper_model=" ")


def test_whisper_local_model_path_resolution():
    """Verify whisper_local_model_path resolves to an absolute filesystem Path."""
    path = settings.whisper_local_model_path
    assert isinstance(path, Path)
    assert path.is_absolute()
    assert "models" in path.name


def test_api_endpoint_with_local_provider_returns_503(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Verify API endpoint returns 503 with actionable error when local model is not downloaded."""
    local_whisper_service.unload_model()
    temp_storage = tmp_path / "recordings_test"
    temp_storage.mkdir(parents=True, exist_ok=True)
    nonexistent_models = tmp_path / "nonexistent_models"
    monkeypatch.setattr(settings, "upload_dir", str(temp_storage))
    monkeypatch.setattr(settings, "transcription_provider", "local")
    monkeypatch.setattr(settings, "whisper_local_model_dir", str(nonexistent_models))

    # Create dummy recording with valid 32-hex recording_id
    rec_id = f"rec_{uuid4().hex}"
    rec_file = temp_storage / f"{rec_id}.webm"
    rec_file.write_bytes(SAMPLE_WEBM_BYTES)

    payload = {
        "recording_id": rec_id,
        "language": "en",
        "prompt": "Test prompt",
    }

    response = client.post("/api/v1/transcriptions/", json=payload)
    assert response.status_code == 503
    data = response.json()
    assert "detail" in data
    assert "model_downloader" in data["detail"]
    assert "--model base" in data["detail"]
