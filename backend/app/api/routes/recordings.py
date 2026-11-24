from datetime import datetime, timezone
import math
from pathlib import Path
from typing import Optional
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, UploadFile, status
from pydantic import BaseModel, Field

from app.core.config import settings

router = APIRouter()

CHUNK_SIZE = 64 * 1024  # 64 KB read buffer

# The six canonical QUILL AI intelligence modes
CANONICAL_AI_MODES = {
    "rita",
    "hermione",
    "lockhart",
    "arthur",
    "mcgonagall",
    "dumbledore",
}


class RecordingUploadResponse(BaseModel):
    """Structured response schema for successfully uploaded voice recordings."""

    recording_id: str = Field(..., description="Unique recording identifier")
    original_filename: str = Field(..., description="Original client-supplied filename")
    stored_filename: str = Field(..., description="Secure server-side storage filename")
    mime_type: str = Field(..., description="Validated audio MIME type")
    file_size_bytes: int = Field(..., description="Exact file size stored on disk in bytes")
    duration_seconds: Optional[float] = Field(None, description="Recorded duration in seconds")
    mode_id: Optional[str] = Field(None, description="Target AI intelligence mode")
    created_at: str = Field(..., description="ISO 8601 UTC timestamp of recording upload")


def validate_audio_container_match(header: bytes, file_ext: str, mime_type: str) -> bool:
    """Validate that the binary header signature strictly matches the declared extension and MIME type.

    - .webm: must start with EBML header 0x1A 0x45 0xDF 0xA3
    - .wav: must start with RIFF .... WAVE
    - .ogg: must start with OggS
    - .mp4 / .m4a: must contain 'ftyp' in the first 16 bytes
    - .mp3: must start with 'ID3' or MPEG audio sync frame 0xFF 0xEx
    - .aac: must start with ADTS sync frame 0xFF 0xF0..0xFF 0xF6
    """
    if len(header) < 4:
        return False

    ext = file_ext.lower()

    if ext == ".webm" or "webm" in mime_type:
        return header.startswith(b"\x1a\x45\xdf\xa3")

    if ext == ".wav" or "wav" in mime_type:
        return header.startswith(b"RIFF") and len(header) >= 12 and header[8:12] == b"WAVE"

    if ext == ".ogg" or "ogg" in mime_type:
        return header.startswith(b"OggS")

    if ext in (".mp4", ".m4a") or "mp4" in mime_type or "m4a" in mime_type:
        return b"ftyp" in header[:16]

    if ext == ".mp3" or "mpeg" in mime_type or "mp3" in mime_type:
        if header.startswith(b"ID3"):
            return True
        if len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xE0) == 0xE0:
            return True
        return False

    if ext == ".aac" or "aac" in mime_type:
        if len(header) >= 2 and header[0] == 0xFF and (header[1] & 0xF6) == 0xF0:
            return True
        return False

    return False


@router.post(
    "/upload",
    response_model=RecordingUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload Voice Recording",
    description="Upload a real-time recorded audio file with validation, size enforcement, and secure private storage.",
)
async def upload_recording(
    file: UploadFile = File(..., description="The audio recording binary file to upload"),
    mode_id: Optional[str] = Form(None, description="Optional target AI intelligence mode (e.g., scholar, creative)"),
    duration_seconds: Optional[float] = Form(None, description="Optional recorded duration in seconds"),
) -> RecordingUploadResponse:
    """Handle voice recording upload with streaming size enforcement and signature verification."""
    # 1. Input validation for mode_id
    clean_mode_id: Optional[str] = None
    if mode_id is not None:
        trimmed_mode = mode_id.strip().lower()
        if len(trimmed_mode) > 50 or trimmed_mode not in CANONICAL_AI_MODES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid mode_id '{mode_id}'. Allowed modes: {', '.join(sorted(CANONICAL_AI_MODES))}",
            )
        clean_mode_id = trimmed_mode

    # 2. Input validation for duration_seconds
    if duration_seconds is not None:
        if math.isnan(duration_seconds) or math.isinf(duration_seconds):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="duration_seconds must be a finite real number.",
            )
        if duration_seconds < 0.0 or duration_seconds > 7200.0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="duration_seconds must be between 0.0 and 7200.0 seconds (up to 2 hours).",
            )

    # 3. Filename sanitization & path traversal prevention
    raw_filename = file.filename or "recording.webm"
    safe_client_name = Path(raw_filename).name  # Strips any directory path components

    file_ext = Path(safe_client_name).suffix.lower()
    if not file_ext:
        file_ext = ".webm"

    if file_ext not in settings.allowed_audio_extensions:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported file extension '{file_ext}'. Allowed extensions: {', '.join(settings.allowed_audio_extensions)}",
        )

    # 4. MIME type normalization and verification
    raw_content_type = file.content_type or "application/octet-stream"
    normalized_mime = raw_content_type.split(";")[0].strip().lower()

    if normalized_mime not in settings.allowed_audio_mime_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported media type '{normalized_mime}'. Allowed audio types: {', '.join(settings.allowed_audio_mime_types)}",
        )

    # 5. Storage directory preparation & target path generation
    storage_dir = settings.upload_path
    try:
        storage_dir.mkdir(parents=True, exist_ok=True)
    except OSError:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to initialize storage directory.",
        ) from None

    recording_id = f"rec_{uuid4().hex}"
    stored_filename = f"{recording_id}{file_ext}"
    target_path = (storage_dir / stored_filename).resolve()

    if storage_dir not in target_path.parents and target_path.parent != storage_dir:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid filename path sequence.",
        )

    total_bytes = 0
    first_chunk = True
    partial_file_created = False

    try:
        try:
            with open(target_path, "wb") as destination:
                partial_file_created = True

                while True:
                    chunk = await file.read(CHUNK_SIZE)
                    if not chunk:
                        break

                    # Inspect first chunk for strict format and container matching
                    if first_chunk:
                        if not validate_audio_container_match(chunk, file_ext, normalized_mime):
                            raise HTTPException(
                                status_code=status.HTTP_400_BAD_REQUEST,
                                detail=f"Audio content signature does not match expected container format for '{file_ext}'.",
                            )
                        first_chunk = False

                    total_bytes += len(chunk)

                    # Enforce max upload size limit dynamically while reading
                    if total_bytes > settings.max_upload_size_bytes:
                        max_mb = settings.max_upload_size_bytes / (1024 * 1024)
                        raise HTTPException(
                            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                            detail=f"File exceeds maximum allowed upload size of {max_mb:.1f} MB.",
                        )

                    destination.write(chunk)

            # Enforce non-empty file
            if total_bytes == 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Uploaded audio file is empty (0 bytes).",
                )

        except HTTPException:
            # Re-raise intended HTTP exceptions while ensuring partial destination file is cleaned up
            if partial_file_created and target_path.exists():
                try:
                    target_path.unlink()
                except OSError:
                    pass
            raise

        except Exception:
            # Handle unexpected OS / filesystem errors with sanitized 500 response
            if partial_file_created and target_path.exists():
                try:
                    target_path.unlink()
                except OSError:
                    pass
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="A server error occurred while storing the audio recording.",
            ) from None

    finally:
        # Guarantee incoming UploadFile handle is always cleanly closed
        await file.close()

    return RecordingUploadResponse(
        recording_id=recording_id,
        original_filename=safe_client_name,
        stored_filename=stored_filename,
        mime_type=normalized_mime,
        file_size_bytes=total_bytes,
        duration_seconds=duration_seconds,
        mode_id=clean_mode_id,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
