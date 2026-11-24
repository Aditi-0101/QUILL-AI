from pathlib import Path
import pytest
from fastapi import UploadFile
from fastapi.testclient import TestClient

from app.main import app
from app.core.config import settings

client = TestClient(app)

# Minimal valid audio container binary fixtures
SAMPLE_WEBM_HEADER = b"\x1a\x45\xdf\xa3\x9f\x42\x86\x81\x01\x42\xf7\x81\x01\x42\xf2\x81\x04\x42\xf3\x81\x08\x42\x82\x84webm" + (b"\x00" * 128)
SAMPLE_WAV_HEADER = b"RIFF$\x00\x00\x00WAVEfmt \x10\x00\x00\x00\x01\x00\x01\x00D\xac\x00\x00\x88X\x01\x00\x02\x00\x10\x00data\x00\x00\x00\x00" + (b"\x00" * 64)
SAMPLE_OGG_HEADER = b"OggS\x00\x02\x00\x00\x00\x00\x00\x00\x00\x00\x12\x34\x56\x78\x00\x00\x00\x00\x00\x00\x00\x00\x01\x00" + (b"\x00" * 64)

CANONICAL_MODES = ["rita", "hermione", "lockhart", "arthur", "mcgonagall", "dumbledore"]


@pytest.fixture(autouse=True)
def isolated_storage(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Ensure all test uploads use an isolated temporary directory."""
    temp_storage = tmp_path / "recordings_test"
    monkeypatch.setattr(settings, "upload_dir", str(temp_storage))
    return temp_storage


def test_valid_webm_upload():
    """Verify that a valid WebM audio file is accepted, saved to disk, and returns 201."""
    files = {"file": ("my_thoughts.webm", SAMPLE_WEBM_HEADER, "audio/webm;codecs=opus")}
    data = {"mode_id": "hermione", "duration_seconds": "14.5"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code == 201

    payload = response.json()
    assert payload["recording_id"].startswith("rec_")
    assert payload["original_filename"] == "my_thoughts.webm"
    assert payload["stored_filename"].endswith(".webm")
    assert payload["mime_type"] == "audio/webm"
    assert payload["file_size_bytes"] == len(SAMPLE_WEBM_HEADER)
    assert payload["duration_seconds"] == 14.5
    assert payload["mode_id"] == "hermione"
    assert "created_at" in payload

    # Verify that NO absolute filesystem paths are exposed in API response
    assert str(settings.upload_path) not in response.text

    # Verify that file actually exists in storage directory
    saved_file = settings.upload_path / payload["stored_filename"]
    assert saved_file.exists()
    assert saved_file.read_bytes() == SAMPLE_WEBM_HEADER


def test_valid_alternative_audio_format_wav():
    """Verify that valid alternative formats (e.g. WAV) are accepted."""
    files = {"file": ("lecture.wav", SAMPLE_WAV_HEADER, "audio/wav")}
    data = {"mode_id": "rita"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code == 201

    payload = response.json()
    assert payload["mime_type"] == "audio/wav"
    assert payload["stored_filename"].endswith(".wav")
    assert (settings.upload_path / payload["stored_filename"]).exists()


def test_valid_alternative_audio_format_ogg():
    """Verify that OGG audio format is accepted."""
    files = {"file": ("notes.ogg", SAMPLE_OGG_HEADER, "audio/ogg")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 201
    assert response.json()["mime_type"] == "audio/ogg"


@pytest.mark.parametrize("mode", CANONICAL_MODES)
def test_valid_canonical_modes(mode: str):
    """Verify that each of the six approved canonical AI mode identifiers is accepted."""
    files = {"file": ("mode_test.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    data = {"mode_id": mode}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code == 201
    assert response.json()["mode_id"] == mode


def test_invalid_mode_rejected():
    """Verify that unrecognized or excessively long mode identifiers return HTTP 400."""
    files = {"file": ("bad_mode.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    data = {"mode_id": "voldemort"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code == 400
    assert "Invalid mode_id" in response.json()["detail"]


def test_negative_duration_rejected():
    """Verify that negative duration values return HTTP 400."""
    files = {"file": ("test.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    data = {"duration_seconds": "-1.5"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code == 400
    assert "duration_seconds must be between" in response.json()["detail"]


def test_duration_exceeding_maximum_rejected():
    """Verify that durations exceeding 7200 seconds (2 hours) return HTTP 400."""
    files = {"file": ("test.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    data = {"duration_seconds": "7201.0"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code == 400
    assert "duration_seconds must be between" in response.json()["detail"]


def test_nan_duration_rejected():
    """Verify that NaN or infinite duration values return HTTP 400 or 422."""
    files = {"file": ("test.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    data = {"duration_seconds": "NaN"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code in (400, 422)


def test_infinite_duration_rejected():
    """Verify that Inf duration values return HTTP 400 or 422."""
    files = {"file": ("test.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    data = {"duration_seconds": "Infinity"}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files, data=data)
    assert response.status_code in (400, 422)


def test_extension_signature_mismatch_rejected():
    """Verify that a file declared as .webm containing WAV bytes is rejected with HTTP 400."""
    # Declared as WebM, but payload has WAV signature
    files = {"file": ("fake_webm.webm", SAMPLE_WAV_HEADER, "audio/webm")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 400
    assert "does not match expected container format" in response.json()["detail"]


def test_unsupported_mime_type_rejected():
    """Verify that unsupported media types (e.g., text, image, json) return HTTP 415."""
    files = {"file": ("document.txt", b"Plain text file content", "text/plain")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 415
    assert "Unsupported" in response.json()["detail"]


def test_invalid_malformed_audio_rejected():
    """Verify that non-audio files or corrupt files with audio MIME headers return HTTP 400."""
    files = {"file": ("fake_audio.webm", b"Random string without audio headers", "audio/webm")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 400
    assert "does not match expected container format" in response.json()["detail"]


def test_empty_audio_file_rejected():
    """Verify that a 0-byte empty file returns HTTP 400."""
    files = {"file": ("empty.webm", b"", "audio/webm")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 400
    assert "empty" in response.json()["detail"].lower()


def test_oversized_upload_rejected(monkeypatch: pytest.MonkeyPatch):
    """Verify that payloads exceeding max_upload_size_bytes return HTTP 413 and clean up."""
    monkeypatch.setattr(settings, "max_upload_size_bytes", 256)

    oversized_data = SAMPLE_WEBM_HEADER + (b"\xFF" * 1024)  # ~1.2 KB > 256 bytes
    files = {"file": ("huge_recording.webm", oversized_data, "audio/webm")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 413
    assert "exceeds maximum allowed upload size" in response.json()["detail"]

    # Verify no partial files were left in the upload directory
    assert len(list(settings.upload_path.glob("*.webm"))) == 0


def test_path_traversal_sanitization():
    """Verify that malicious directory traversal filenames are strictly sanitized."""
    malicious_name = "../../../../etc/passwd.webm"
    files = {"file": (malicious_name, SAMPLE_WEBM_HEADER, "audio/webm")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 201

    payload = response.json()
    assert payload["original_filename"] == "passwd.webm"
    assert payload["stored_filename"].startswith("rec_")
    stored_file = settings.upload_path / payload["stored_filename"]
    assert stored_file.exists()
    assert stored_file.parent == settings.upload_path


def test_storage_directory_auto_creation(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    """Verify that non-existent storage directories are created safely on demand."""
    nested_dir = tmp_path / "deeply" / "nested" / "audio_sanctum"
    assert not nested_dir.exists()

    monkeypatch.setattr(settings, "upload_dir", str(nested_dir))

    files = {"file": ("voice.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 201

    assert nested_dir.exists()
    assert (nested_dir / response.json()["stored_filename"]).exists()


def test_partial_file_cleanup_on_failure(monkeypatch: pytest.MonkeyPatch):
    """Verify that if an error occurs mid-stream, partial files on disk are unlinked."""
    monkeypatch.setattr(settings, "max_upload_size_bytes", 100)

    payload = SAMPLE_WEBM_HEADER + (b"\x00" * 500)
    files = {"file": ("cut_short.webm", payload, "audio/webm")}

    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 413

    # Storage directory must have zero lingering files
    assert list(settings.upload_path.iterdir()) == []


def test_uploadfile_closed_on_success(monkeypatch: pytest.MonkeyPatch):
    """Verify that the incoming FastAPI UploadFile handle is explicitly closed on success."""
    import starlette.datastructures as sd

    closed_events = []
    original_close = sd.UploadFile.close

    async def mock_close(self):
        closed_events.append(True)
        await original_close(self)

    monkeypatch.setattr(sd.UploadFile, "close", mock_close)

    files = {"file": ("cleanup_success.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 201
    assert len(closed_events) >= 1


def test_uploadfile_closed_on_failure(monkeypatch: pytest.MonkeyPatch):
    """Verify that the incoming FastAPI UploadFile handle is explicitly closed on failure."""
    import starlette.datastructures as sd

    closed_events = []
    original_close = sd.UploadFile.close

    async def mock_close(self):
        closed_events.append(True)
        await original_close(self)

    monkeypatch.setattr(sd.UploadFile, "close", mock_close)

    # Trigger failure via signature mismatch
    files = {"file": ("cleanup_failure.webm", b"Invalid content", "audio/webm")}
    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 400
    assert len(closed_events) >= 1


def test_unexpected_filesystem_error_handling(monkeypatch: pytest.MonkeyPatch):
    """Verify that unexpected filesystem errors return sanitized 500 without leaking paths."""
    def broken_open(*args, **kwargs):
        raise OSError("Simulated disk controller hardware failure")

    monkeypatch.setattr("builtins.open", broken_open)

    files = {"file": ("disk_fail.webm", SAMPLE_WEBM_HEADER, "audio/webm")}
    response = client.post(f"{settings.api_v1_prefix}/recordings/upload", files=files)
    assert response.status_code == 500
    assert response.json()["detail"] == "A server error occurred while storing the audio recording."
    # Ensure no internal traceback or disk failure string leaked
    assert "Simulated disk" not in response.text
