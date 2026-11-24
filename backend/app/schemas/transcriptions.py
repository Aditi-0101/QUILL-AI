from typing import Optional
from pydantic import BaseModel, Field, field_validator

CANONICAL_AI_MODES = {
    "rita",
    "hermione",
    "lockhart",
    "arthur",
    "mcgonagall",
    "dumbledore",
}

SUPPORTED_LANGUAGES = {"auto", "en", "hi"}


class TranscriptionRequest(BaseModel):
    """Request schema for initiating speech-to-text transcription."""

    recording_id: str = Field(
        ...,
        pattern=r"^rec_[0-9a-f]{32}$",
        description="Exact recording identifier generated during audio upload",
        examples=["rec_e8b91986427d42858da372fb3676cf74"],
    )
    language: Optional[str] = Field(
        default="auto",
        description="Target spoken language code: 'auto', 'en', or 'hi'",
    )
    prompt: Optional[str] = Field(
        default=None,
        max_length=200,
        description="Optional context prompt to guide transcription vocabulary (max 200 chars)",
    )
    mode_id: Optional[str] = Field(
        default=None,
        description="Canonical AI mode identifier (rita, hermione, lockhart, arthur, mcgonagall, dumbledore)",
    )

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: Optional[str]) -> str:
        if v is None:
            return "auto"
        clean = v.strip().lower()
        if clean not in SUPPORTED_LANGUAGES:
            raise ValueError(
                f"language must be one of: {', '.join(sorted(SUPPORTED_LANGUAGES))}"
            )
        return clean

    @field_validator("mode_id")
    @classmethod
    def validate_mode_id(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        clean = v.strip().lower()
        if clean not in CANONICAL_AI_MODES:
            raise ValueError(
                f"Invalid mode_id '{v}'. Allowed modes: {', '.join(sorted(CANONICAL_AI_MODES))}"
            )
        return clean


class TranscriptionResponse(BaseModel):
    """Structured response schema for successfully completed voice transcriptions."""

    transcription_id: str = Field(..., description="Unique transcription identifier")
    recording_id: str = Field(..., description="Matching recording identifier")
    status: str = Field(default="completed", description="Transcription processing status")
    text: str = Field(..., description="Full transcribed text content")
    language: str = Field(..., description="Language detected or specified")
    duration_seconds: float = Field(..., description="Audio duration in seconds")
    words_count: int = Field(..., description="Total word count computed deterministically")
    mode_id: Optional[str] = Field(None, description="Preserved target AI mode identifier")
    created_at: str = Field(..., description="ISO 8601 UTC timestamp of transcription completion")
