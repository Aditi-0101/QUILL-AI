import asyncio
import logging
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app
from app.services.whisper import WHISPER_API_URL

client = TestClient(app)

SAMPLE_WEBM_BYTES = b"\x1a\x45\xdf\xa3\x9f\x42\x86\x81\x01\x42\xf7\x81\x01\x42\xf2\x81\x04\x42\xf3\x81\x08\x42\x82\x84webm" + (b"\x00" * 64)


@pytest.fixture(autouse=True)
def isolated_storage_and_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Ensure test recordings use an isolated temporary directory and a configured mock API key."""
    temp_storage = tmp_path / "recordings_test"
    temp_storage.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(settings, "upload_dir", str(temp_storage))
    monkeypatch.setattr(settings, "openai_api_key", "sk-mock-valid-api-key-for-unit-testing-only")
    monkeypatch.setattr(settings, "transcription_provider", "openai")
    # Resolve sleep instantly to keep retry tests running in milliseconds
    monkeypatch.setattr(asyncio, "sleep", AsyncMock())
    return temp_storage


def create_test_recording(filename: str, content: bytes = SAMPLE_WEBM_BYTES) -> Path:
    """Helper to safely write a fixture recording file to the active test upload directory."""
    path = settings.upload_path / filename
    path.write_bytes(content)
    return path


def mock_response(status_code: int = 200, json_data: dict = None, headers: dict = None) -> MagicMock:
    """Helper to generate a mock httpx.Response object."""
    mock = MagicMock(spec=httpx.Response)
    mock.status_code = status_code
    mock.headers = headers or {}
    mock.json.return_value = json_data or {}
    return mock


# ==============================================================================
# 1. Successful English Transcription
# ==============================================================================
def test_transcription_success_en(monkeypatch: pytest.MonkeyPatch):
    """Verify successful English speech-to-text response parsing and word count."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_json = {
        "text": "The scholar must synthesize facts into deep understanding.",
        "language": "english",
        "duration": 14.5,
    }
    mock_post = AsyncMock(return_value=mock_response(200, mock_json))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "language": "en", "mode_id": "hermione"},
    )
    assert response.status_code == 200
    payload = response.json()

    assert payload["transcription_id"].startswith("trn_")
    assert payload["recording_id"] == rec_id
    assert payload["status"] == "completed"
    assert payload["text"] == "The scholar must synthesize facts into deep understanding."
    assert payload["language"] == "english"
    assert payload["duration_seconds"] == 14.5
    assert payload["words_count"] == 8
    assert payload["mode_id"] == "hermione"
    assert "created_at" in payload


# ==============================================================================
# 2. Successful Hindi Transcription with Devanagari Output
# ==============================================================================
def test_transcription_success_hi(monkeypatch: pytest.MonkeyPatch):
    """Verify UTF-8 Devanagari Hindi text handling and word count."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_json = {
        "text": "ज्ञान ही वास्तविक शक्ति है।",
        "language": "hindi",
        "duration": 8.2,
    }
    mock_post = AsyncMock(return_value=mock_response(200, mock_json))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "language": "hi", "mode_id": "dumbledore"},
    )
    assert response.status_code == 200
    payload = response.json()

    assert payload["text"] == "ज्ञान ही वास्तविक शक्ति है।"
    assert payload["language"] == "hindi"
    assert payload["words_count"] == 5
    assert payload["mode_id"] == "dumbledore"


# ==============================================================================
# 3. Automatic Language Detection
# ==============================================================================
def test_transcription_language_auto(monkeypatch: pytest.MonkeyPatch):
    """Verify that language='auto' omits the language parameter in the upstream request."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "Automatic speech detection.", "language": "en", "duration": 4.0})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "language": "auto"},
    )
    assert response.status_code == 200
    assert "language" not in captured_data  # Omitted for provider auto-detection


# ==============================================================================
# 4. Missing Server-Side API Key returns 503
# ==============================================================================
def test_missing_api_key_returns_503(monkeypatch: pytest.MonkeyPatch):
    """Verify that unconfigured OPENAI_API_KEY returns a clean HTTP 503."""
    monkeypatch.setattr(settings, "openai_api_key", None)
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 503
    assert "missing OPENAI_API_KEY" in response.json()["detail"]


# ==============================================================================
# 5. Invalid Recording ID Rejected (Pydantic 422)
# ==============================================================================
def test_invalid_recording_id_rejected():
    """Verify regex validation rejects improperly formatted recording IDs."""
    # Too short
    res1 = client.post(f"{settings.api_v1_prefix}/transcriptions/", json={"recording_id": "rec_1234"})
    assert res1.status_code == 422

    # Malformed prefix
    res2 = client.post(f"{settings.api_v1_prefix}/transcriptions/", json={"recording_id": "audio_" + ("a" * 32)})
    assert res2.status_code == 422

    # Uppercase or non-hex
    res3 = client.post(f"{settings.api_v1_prefix}/transcriptions/", json={"recording_id": "rec_" + ("Z" * 32)})
    assert res3.status_code == 422


# ==============================================================================
# 6. Missing Recording File Returns 404
# ==============================================================================
def test_missing_recording_returns_404():
    """Verify that an ID matching the pattern but not present on disk returns HTTP 404."""
    nonexistent_id = f"rec_{uuid4().hex}"
    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": nonexistent_id},
    )
    assert response.status_code == 404
    assert "not found in storage" in response.json()["detail"]


# ==============================================================================
# 7. Path Traversal Attempts Rejected
# ==============================================================================
def test_path_traversal_attempts_rejected():
    """Verify path traversal characters fail Pydantic validation before touching filesystem."""
    traversal_id = "../../etc/passwd"
    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": traversal_id},
    )
    assert response.status_code == 422


# ==============================================================================
# 8. Multiple Matching Recording Files Rejected Safely
# ==============================================================================
def test_multiple_matching_recording_files_rejected_safely():
    """Verify that if conflicting files with the same recording_id exist, the service fails safely."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")
    create_test_recording(f"{rec_id}.wav")  # Conflicting second file

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 400
    assert "Conflicting multiple recording files" in response.json()["detail"]


# ==============================================================================
# 9. Unsupported Standalone AAC Rejected
# ==============================================================================
def test_unsupported_standalone_aac_rejected():
    """Verify that standalone raw .aac recordings are rejected with HTTP 400."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.aac")

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 400
    assert "Standalone raw AAC audio is not supported" in response.json()["detail"]


# ==============================================================================
# 10. Provider 401 Authentication Mapping (No Retry)
# ==============================================================================
def test_provider_401_mapping(monkeypatch: pytest.MonkeyPatch):
    """Verify that upstream 401 returns HTTP 502 without retrying."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_401(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(401, {"error": {"message": "Invalid API key"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_401)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 502
    assert "authentication failed" in response.json()["detail"]
    assert call_count == 1  # Strictly no retry on 401


# ==============================================================================
# 11. Provider 429 Retry Exhaustion
# ==============================================================================
def test_provider_429_retry_exhaustion(monkeypatch: pytest.MonkeyPatch):
    """Verify that upstream 429 retries twice (total 3 attempts) before returning HTTP 502."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_429(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(429, {"error": {"message": "Rate limit reached"}}, headers={"Retry-After": "1"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_429)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 502
    assert "rate limit exceeded" in response.json()["detail"]
    assert call_count == 3  # Initial + 2 retries


# ==============================================================================
# 12. Provider 5xx Retry Exhaustion
# ==============================================================================
def test_provider_5xx_retry_exhaustion(monkeypatch: pytest.MonkeyPatch):
    """Verify that upstream 500 retries twice (total 3 attempts) before returning HTTP 502."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_500(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(500, {"error": {"message": "Internal error"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_500)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 502
    assert "temporary error" in response.json()["detail"]
    assert call_count == 3  # Initial + 2 retries


# ==============================================================================
# 13. Connect Timeout Retry
# ==============================================================================
def test_connect_timeout_retry(monkeypatch: pytest.MonkeyPatch):
    """Verify that connection timeout retries once and can recover."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_connect(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        if call_count == 1:
            raise httpx.ConnectTimeout("Connection refused")
        return mock_response(200, {"text": "Recovered after connect timeout.", "language": "en", "duration": 3.0})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_connect)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["text"] == "Recovered after connect timeout."
    assert call_count == 2


# ==============================================================================
# 14. Read Timeout Without Retry
# ==============================================================================
def test_read_timeout_no_retry(monkeypatch: pytest.MonkeyPatch):
    """Verify that read timeout immediately returns HTTP 504 without retrying."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_read(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        raise httpx.ReadTimeout("Socket read timed out")

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_read)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 504
    assert "read timed out" in response.json()["detail"]
    assert call_count == 1  # Strictly no retry on read timeout


# ==============================================================================
# 15. Invalid Provider Audio Response Mapping (HTTP 400)
# ==============================================================================
def test_invalid_provider_audio_response_mapping(monkeypatch: pytest.MonkeyPatch):
    """Verify that provider 400 rejection returns sanitized HTTP 400."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_post = AsyncMock(return_value=mock_response(400, {"error": {"message": "Corrupt audio stream"}}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 400
    assert "Audio file could not be processed" in response.json()["detail"]


# ==============================================================================
# 16. Empty Transcript Handling
# ==============================================================================
def test_empty_transcript_handling(monkeypatch: pytest.MonkeyPatch):
    """Verify that whitespace/empty transcript responses return a controlled HTTP 400."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_post = AsyncMock(return_value=mock_response(200, {"text": "   ", "language": "en"}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 400
    assert "No intelligible speech" in response.json()["detail"]


# ==============================================================================
# 17. Missing Optional Verbose JSON Fields Fallback
# ==============================================================================
def test_missing_optional_verbose_json_fields(monkeypatch: pytest.MonkeyPatch):
    """Verify graceful handling when optional duration or language fields are absent."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    # Omitting language and duration
    mock_post = AsyncMock(return_value=mock_response(200, {"text": "Essential text only."}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "language": "en"},
    )
    assert response.status_code == 200
    payload = response.json()
    assert payload["text"] == "Essential text only."
    assert payload["language"] == "en"  # Falls back to requested language
    assert payload["duration_seconds"] == 0.0
    assert payload["words_count"] == 3


# ==============================================================================
# 18. Mode ID Validation and Response Preservation
# ==============================================================================
def test_mode_id_validation_and_preservation(monkeypatch: pytest.MonkeyPatch):
    """Verify that mode_id is validated against canonical modes and preserved in response."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    # Invalid mode_id rejected with 422
    res_bad = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "mode_id": "voldemort"},
    )
    assert res_bad.status_code == 422

    # Valid canonical mode_id preserved
    mock_post = AsyncMock(return_value=mock_response(200, {"text": "Editorial thought.", "language": "en"}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    res_good = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "mode_id": "mcgonagall"},
    )
    assert res_good.status_code == 200
    assert res_good.json()["mode_id"] == "mcgonagall"


# ==============================================================================
# 19. Word Count Correctness
# ==============================================================================
def test_word_count_correctness(monkeypatch: pytest.MonkeyPatch):
    """Verify deterministic whitespace-based word count calculation."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    ten_words = "One two three four five six seven eight nine ten."
    mock_post = AsyncMock(return_value=mock_response(200, {"text": ten_words, "language": "en"}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 200
    assert response.json()["words_count"] == 10


# ==============================================================================
# 20. No Transcript or API Key Leakage in Logs
# ==============================================================================
def test_no_transcript_or_api_key_leakage_in_logs(monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture):
    """Verify that private transcript content and API keys are strictly excluded from logs."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    secret_key = "sk-super-secret-key-that-must-never-appear-in-logs"
    secret_text = "Classified secret spoken thought that must never be logged"

    monkeypatch.setattr(settings, "openai_api_key", secret_key)
    mock_post = AsyncMock(return_value=mock_response(200, {"text": secret_text, "language": "en", "duration": 5.0}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    with caplog.at_level(logging.DEBUG):
        response = client.post(
            f"{settings.api_v1_prefix}/transcriptions/",
            json={"recording_id": rec_id},
        )
        assert response.status_code == 200

    # Ensure zero secrets or sensitive transcript bodies leaked into logger output
    assert secret_key not in caplog.text
    assert secret_text not in caplog.text
