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
from app.services.groq_whisper import GroqWhisperService, groq_whisper_service

client = TestClient(app)

SAMPLE_WEBM_BYTES = b"\x1a\x45\xdf\xa3\x9f\x42\x86\x81\x01\x42\xf7\x81\x01\x42\xf2\x81\x04\x42\xf3\x81\x08\x42\x82\x84webm" + (b"\x00" * 64)


@pytest.fixture(autouse=True)
def isolated_groq_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Ensure test recordings use an isolated temporary directory and configured mock Groq settings."""
    temp_storage = tmp_path / "recordings_groq_test"
    temp_storage.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(settings, "upload_dir", str(temp_storage))
    monkeypatch.setattr(settings, "transcription_provider", "groq")
    monkeypatch.setattr(settings, "groq_api_key", "gsk-mock-valid-groq-api-key-for-testing")
    monkeypatch.setattr(asyncio, "sleep", AsyncMock())
    return temp_storage


def create_test_recording(filename: str, content: bytes = SAMPLE_WEBM_BYTES) -> Path:
    """Helper to safely write a fixture recording file to the test upload directory."""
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
def test_groq_transcription_success_en(monkeypatch: pytest.MonkeyPatch):
    """Verify successful English speech-to-text response parsing and word count on Groq."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_json = {
        "text": "The scholar must synthesize facts into deep understanding.",
        "language": "English",  # Groq returns capitalized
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
    assert payload["language"] == "en"  # Normalized from "English"
    assert payload["duration_seconds"] == 14.5
    assert payload["words_count"] == 8
    assert payload["mode_id"] == "hermione"
    assert "created_at" in payload


# ==============================================================================
# 2. Successful Hindi Transcription with Devanagari Output
# ==============================================================================
def test_groq_transcription_success_hi(monkeypatch: pytest.MonkeyPatch):
    """Verify UTF-8 Devanagari Hindi text handling and language normalization to 'hi'."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_json = {
        "text": "ज्ञान ही वास्तविक शक्ति है।",
        "language": "Hindi",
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
    assert payload["language"] == "hi"  # Normalized from "Hindi"
    assert payload["words_count"] == 5
    assert payload["mode_id"] == "dumbledore"


# ==============================================================================
# 3. Automatic Language Detection
# ==============================================================================
def test_groq_language_auto_omits_parameter(monkeypatch: pytest.MonkeyPatch):
    """Verify that language='auto' omits the language parameter in Groq multipart request."""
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
    assert "language" not in captured_data


# ==============================================================================
# 4. Explicit Language Passed
# ==============================================================================
def test_groq_explicit_language_passed(monkeypatch: pytest.MonkeyPatch):
    """Verify explicit language code is passed in lowercase to Groq."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "French audio.", "language": "fr", "duration": 2.0})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "language": "en"},
    )
    assert response.status_code == 200
    assert captured_data.get("language") == "en"


# ==============================================================================
# 5. Prompt Passed When Tokenizer Verified
# ==============================================================================
def test_groq_prompt_passed_when_tokenizer_verified(monkeypatch: pytest.MonkeyPatch):
    """Verify prompt is passed when verified tokenizer confirms token count <= 224."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    # Mock a verified tokenizer on groq_whisper_service
    mock_tok = MagicMock()
    mock_tok.encode.return_value = MagicMock(ids=[101, 102, 103])
    monkeypatch.setattr(groq_whisper_service, "_tokenizer", mock_tok)
    monkeypatch.setattr(groq_whisper_service, "_tokenizer_verified", True)

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "Response with prompt.", "language": "en"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "prompt": "Technical medical vocabulary"},
    )
    assert response.status_code == 200
    assert captured_data.get("prompt") == "Technical medical vocabulary"


# ==============================================================================
# 6. Prompt Omitted When Tokenizer Unavailable
# ==============================================================================
def test_groq_prompt_omitted_when_tokenizer_unavailable(monkeypatch: pytest.MonkeyPatch):
    """Verify prompt is omitted entirely if tokenizer is unavailable and prompt exceeds safe heuristic."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    monkeypatch.setattr(groq_whisper_service, "_tokenizer", None)
    monkeypatch.setattr(groq_whisper_service, "_tokenizer_verified", False)

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "Response text.", "language": "en"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    long_prompt = "This is a very long ASCII prompt that exceeds twelve words and sixty characters threshold definitely."
    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "prompt": long_prompt},
    )
    assert response.status_code == 200
    assert "prompt" not in captured_data


# ==============================================================================
# 7. Prompt Omitted on Tokenizer Initialization Failure
# ==============================================================================
def test_groq_prompt_omitted_on_tokenizer_initialization_failure(monkeypatch: pytest.MonkeyPatch):
    """Verify prompt is omitted safely if tokenizer raises an exception during verify_and_truncate_prompt."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    mock_tok = MagicMock()
    mock_tok.encode.side_effect = RuntimeError("Tokenizer crash")
    monkeypatch.setattr(groq_whisper_service, "_tokenizer", mock_tok)
    monkeypatch.setattr(groq_whisper_service, "_tokenizer_verified", True)

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "Response.", "language": "en"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "prompt": "Any prompt"},
    )
    assert response.status_code == 200
    assert "prompt" not in captured_data


# ==============================================================================
# 8. Prompt Omitted on Tokenizer Special Tokens Mismatch
# ==============================================================================
def test_groq_prompt_omitted_on_tokenizer_special_tokens_mismatch():
    """Verify tokenizer compatibility check fails if canonical Whisper special tokens are missing."""
    mock_tok = MagicMock()
    mock_tok.get_vocab_size.return_value = 51865
    mock_tok.get_vocab.return_value = {"<|endoftext|>": 99999}  # Mismatched ID

    assert not GroqWhisperService._verify_tokenizer_compatibility(mock_tok)


# ==============================================================================
# 9. Prompt Omitted on Hindi Devanagari When Tokenizer Unverified
# ==============================================================================
def test_groq_prompt_omitted_on_hindi_devanagari_when_tokenizer_unverified(monkeypatch: pytest.MonkeyPatch):
    """Verify non-ASCII Devanagari prompt is omitted when tokenizer is unverified to prevent token overflow."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    monkeypatch.setattr(groq_whisper_service, "_tokenizer_verified", False)

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "Output.", "language": "hi"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "prompt": "नमस्ते भारत ज्ञान"},
    )
    assert response.status_code == 200
    assert "prompt" not in captured_data


# ==============================================================================
# 10. Prompt Omitted on Mixed Script When Tokenizer Unverified
# ==============================================================================
def test_groq_prompt_omitted_on_mixed_script_when_tokenizer_unverified(monkeypatch: pytest.MonkeyPatch):
    """Verify mixed Latin and Devanagari prompt is omitted when tokenizer is unverified."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    monkeypatch.setattr(groq_whisper_service, "_tokenizer_verified", False)

    captured_data = {}

    async def mock_post_capture(self, url, **kwargs):
        captured_data.update(kwargs.get("data", {}))
        return mock_response(200, {"text": "Output.", "language": "hi"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_capture)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id, "prompt": "Doctor साहब नमस्ते"},
    )
    assert response.status_code == 200
    assert "prompt" not in captured_data


# ==============================================================================
# 11. Complete Encode-Decode-Reencode Truncation Verification
# ==============================================================================
def test_groq_prompt_encode_decode_reencode_truncation_verification(monkeypatch: pytest.MonkeyPatch):
    """Verify prompt > 224 tokens is truncated to 200 tokens, decoded, and re-encoded to verify count <= 224."""
    mock_tok = MagicMock()
    # Initial encode returns 250 tokens
    initial_ids = list(range(250))
    # Re-encode returns 200 tokens
    reencoded_ids = list(range(200))

    mock_tok.encode.side_effect = [
        MagicMock(ids=initial_ids),
        MagicMock(ids=reencoded_ids),
    ]
    mock_tok.decode.return_value = "Truncated safe text"

    monkeypatch.setattr(groq_whisper_service, "_tokenizer", mock_tok)
    monkeypatch.setattr(groq_whisper_service, "_tokenizer_verified", True)

    result = groq_whisper_service.verify_and_truncate_prompt("A very long prompt repeating many tokens...")
    assert result == "Truncated safe text"
    assert mock_tok.decode.called
    assert mock_tok.encode.call_count == 2


# ==============================================================================
# 12. Missing Server-Side API Key returns 503
# ==============================================================================
def test_groq_missing_api_key_returns_503(monkeypatch: pytest.MonkeyPatch):
    """Verify unconfigured GROQ_API_KEY returns HTTP 503 Service Unavailable."""
    monkeypatch.setattr(settings, "groq_api_key", None)
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 503
    assert "missing GROQ_API_KEY" in response.json()["detail"]


# ==============================================================================
# 13. Provider 401 Authentication Mapping (No Retry)
# ==============================================================================
def test_groq_401_returns_502_no_retry(monkeypatch: pytest.MonkeyPatch):
    """Verify that upstream 401 returns HTTP 502 with strictly 1 call (no retry)."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_401(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(401, {"error": {"message": "Invalid API Key"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_401)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 502
    assert "authentication failed" in response.json()["detail"]
    assert call_count == 1


# ==============================================================================
# 14. Invalid Audio 400 (No Retry)
# ==============================================================================
def test_groq_400_invalid_audio_returns_400_no_retry(monkeypatch: pytest.MonkeyPatch):
    """Verify upstream 400 audio rejection returns HTTP 400 without retrying."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_400(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(400, {"error": {"message": "Corrupt stream"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_400)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 400
    assert "could not be processed" in response.json()["detail"]
    assert call_count == 1


# ==============================================================================
# 15. Payload Too Large 413 (No Retry)
# ==============================================================================
def test_groq_413_payload_too_large_returns_400(monkeypatch: pytest.MonkeyPatch):
    """Verify upstream 413 payload too large returns HTTP 400 without retrying."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_413(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(413, {"error": {"message": "Payload too large"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_413)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 400
    assert "25 MB" in response.json()["detail"]
    assert call_count == 1


# ==============================================================================
# 16. Rate Limit 429 Retry Exhaustion with Retry-After
# ==============================================================================
def test_groq_429_retry_exhaustion_with_retry_after(monkeypatch: pytest.MonkeyPatch):
    """Verify that upstream 429 retries twice (3 attempts total) honoring Retry-After before returning 502."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_429(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(429, {"error": {"message": "Rate limited"}}, headers={"Retry-After": "1.5"})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_429)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 502
    assert "rate limit exceeded" in response.json()["detail"]
    assert call_count == 3


# ==============================================================================
# 17. Server Error 5xx Retry Exhaustion with Jitter
# ==============================================================================
def test_groq_5xx_retry_exhaustion_with_jitter(monkeypatch: pytest.MonkeyPatch):
    """Verify that upstream 500 retries twice (3 attempts total) with exponential backoff before returning 502."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    call_count = 0

    async def mock_post_500(self, url, **kwargs):
        nonlocal call_count
        call_count += 1
        return mock_response(500, {"error": {"message": "Internal Groq Error"}})

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post_500)

    response = client.post(
        f"{settings.api_v1_prefix}/transcriptions/",
        json={"recording_id": rec_id},
    )
    assert response.status_code == 502
    assert "temporary error" in response.json()["detail"]
    assert call_count == 3


# ==============================================================================
# 18. Connect Timeout Retry Success
# ==============================================================================
def test_groq_connect_timeout_retry_success(monkeypatch: pytest.MonkeyPatch):
    """Verify that connection timeout retries once and recovers on second attempt."""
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
    assert response.json()["text"] == "Recovered after connect timeout."
    assert call_count == 2


# ==============================================================================
# 19. Read Timeout Without Retry (Billing Protection)
# ==============================================================================
def test_groq_read_timeout_strictly_no_retry(monkeypatch: pytest.MonkeyPatch):
    """Verify that read timeout immediately returns HTTP 504 without retrying, preventing duplicate billing."""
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
    assert call_count == 1


# ==============================================================================
# 20. Empty Transcript Handling
# ==============================================================================
def test_groq_empty_transcript_returns_400(monkeypatch: pytest.MonkeyPatch):
    """Verify that whitespace/silent transcript responses return HTTP 400."""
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
# 21. No Secrets or Transcript Leakage in Logs
# ==============================================================================
def test_groq_no_secrets_or_transcript_in_logs(monkeypatch: pytest.MonkeyPatch, caplog: pytest.LogCaptureFixture):
    """Verify that GROQ_API_KEY and raw private transcript text are strictly excluded from logs."""
    rec_id = f"rec_{uuid4().hex}"
    create_test_recording(f"{rec_id}.webm")

    secret_key = "gsk-ultra-classified-key-never-log"
    secret_text = "Private medical transcription text never log"

    monkeypatch.setattr(settings, "groq_api_key", secret_key)
    mock_post = AsyncMock(return_value=mock_response(200, {"text": secret_text, "language": "en", "duration": 5.0}))
    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    with caplog.at_level(logging.DEBUG):
        response = client.post(
            f"{settings.api_v1_prefix}/transcriptions/",
            json={"recording_id": rec_id},
        )
        assert response.status_code == 200

    assert secret_key not in caplog.text
    assert secret_text not in caplog.text
