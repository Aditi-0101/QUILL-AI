from datetime import datetime, timezone
import logging
from pathlib import Path
from typing import Dict
from uuid import uuid4

from fastapi import APIRouter, HTTPException, status

from app.core.config import settings
from app.schemas.transcriptions import TranscriptionRequest, TranscriptionResponse
from app.services.factory import get_transcription_service
from app.services.whisper import (
    WhisperAuthError,
    WhisperConfigError,
    WhisperEmptyTranscriptError,
    WhisperError,
    WhisperInvalidAudioError,
    WhisperRateLimitError,
    WhisperServerError,
    WhisperTimeoutError,
)

logger = logging.getLogger("quill_ai.transcriptions_api")
router = APIRouter()

# Extension to MIME type mapping for verified Whisper intake
EXTENSION_MIME_MAP: Dict[str, str] = {
    ".webm": "audio/webm",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".mp4": "audio/mp4",
    ".m4a": "audio/m4a",
    ".mp3": "audio/mpeg",
}


@router.post(
    "/",
    response_model=TranscriptionResponse,
    status_code=status.HTTP_200_OK,
    summary="Transcribe Voice Recording",
    description="Transcribe a verified voice recording using OpenAI Whisper speech-to-text intelligence.",
)
async def transcribe_recording(request: TranscriptionRequest) -> TranscriptionResponse:
    """Handle speech-to-text transcription for an existing uploaded recording reference."""
    storage_dir = settings.upload_path
    if not storage_dir.exists():
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Recording '{request.recording_id}' not found.",
        )

    # Resolve recording file strictly within upload_path
    # Rule: Exactly one matching file must exist. Multiple matches must fail safely.
    pattern = f"{request.recording_id}.*"
    matching_files = [p for p in storage_dir.glob(pattern) if p.is_file()]

    if len(matching_files) == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Recording '{request.recording_id}' not found in storage.",
        )

    if len(matching_files) > 1:
        logger.error(
            "Multiple candidate recording files found for recording_id: %s (count: %d)",
            request.recording_id,
            len(matching_files),
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Conflicting multiple recording files found for the specified recording_id.",
        )

    target_file = matching_files[0].resolve()

    # Path traversal verification
    if storage_dir not in target_file.parents and target_file.parent != storage_dir:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid recording storage path.",
        )

    # Container & Format compatibility validation
    file_ext = target_file.suffix.lower()

    # Standalone raw AAC rejection (Whisper natively supports WebM, MP4, M4A, OGG, WAV, MP3)
    if file_ext == ".aac":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Standalone raw AAC audio is not supported for transcription. Please record using WebM, MP4/M4A, OGG, or WAV.",
        )

    mime_type = EXTENSION_MIME_MAP.get(file_ext, "audio/webm")

    # Execute speech-to-text transcription via configured provider service
    try:
        service = get_transcription_service()
        result = await service.transcribe_file(
            file_path=target_file,
            mime_type=mime_type,
            language=request.language,
            prompt=request.prompt,
        )
    except WhisperConfigError as e:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=e.message)
    except WhisperAuthError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=e.message)
    except WhisperRateLimitError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=e.message)
    except WhisperServerError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=e.message)
    except WhisperTimeoutError as e:
        raise HTTPException(status_code=status.HTTP_504_GATEWAY_TIMEOUT, detail=e.message)
    except WhisperInvalidAudioError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=e.message)
    except WhisperEmptyTranscriptError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=e.message)
    except WhisperError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred during transcription processing.",
        ) from None

    transcription_id = f"trn_{uuid4().hex}"

    return TranscriptionResponse(
        transcription_id=transcription_id,
        recording_id=request.recording_id,
        status="completed",
        text=result.text,
        language=result.language,
        duration_seconds=result.duration_seconds,
        words_count=result.words_count,
        mode_id=request.mode_id,
        created_at=datetime.now(timezone.utc).isoformat(),
    )
