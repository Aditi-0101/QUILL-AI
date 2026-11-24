from pathlib import Path
from typing import List, Optional, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings managed via environment variables and Pydantic Settings."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Core application metadata
    app_name: str = "QUILL AI"
    environment: str = "development"
    debug: bool = True
    version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"

    # CORS configuration: allows local Next.js frontend communication
    cors_origins: Union[List[str], str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    # Storage & Upload configuration
    upload_dir: str = "storage/recordings"
    max_upload_size_bytes: int = 25 * 1024 * 1024  # 25 MB default limit
    allowed_audio_mime_types: List[str] = [
        "audio/webm",
        "audio/ogg",
        "audio/mp4",
        "audio/wav",
        "audio/x-wav",
        "audio/wave",
        "audio/mpeg",
        "audio/mp3",
        "audio/x-m4a",
        "audio/aac",
    ]
    allowed_audio_extensions: List[str] = [
        ".webm",
        ".ogg",
        ".mp4",
        ".m4a",
        ".wav",
        ".mp3",
        ".aac",
    ]

    # Speech-to-Text Provider configuration (Default: groq)
    transcription_provider: str = "groq"

    # Speech-to-Text: Groq Cloud Provider configuration (Primary)
    groq_api_key: Optional[str] = None
    groq_whisper_model: str = "whisper-large-v3-turbo"
    groq_api_url: str = "https://api.groq.com/openai/v1/audio/transcriptions"
    groq_timeout: float = 60.0

    # Speech-to-Text: OpenAI Whisper API configuration (Alternative)
    openai_api_key: Optional[str] = None
    whisper_model: str = "whisper-1"
    whisper_timeout: float = 60.0

    # Speech-to-Text: Local Whisper Engine configuration (Offline - Phase 8.3B.1)
    whisper_local_model: str = "base"
    whisper_local_compute_type: str = "int8"
    whisper_local_device: str = "cpu"
    whisper_local_threads: int = 6
    whisper_local_model_dir: str = "storage/models"
    whisper_local_max_concurrent: int = 1

    @property
    def upload_path(self) -> Path:
        """Return the resolved filesystem Path for storage, ensuring safety."""
        path = Path(self.upload_dir)
        if not path.is_absolute():
            backend_root = Path(__file__).resolve().parent.parent.parent
            path = (backend_root / path).resolve()
        return path

    @property
    def whisper_local_model_path(self) -> Path:
        """Return the resolved filesystem Path for the local Whisper model cache."""
        path = Path(self.whisper_local_model_dir)
        if not path.is_absolute():
            backend_root = Path(__file__).resolve().parent.parent.parent
            path = (backend_root / path).resolve()
        return path

    @field_validator("transcription_provider")
    @classmethod
    def validate_transcription_provider(cls, v: str) -> str:
        provider = v.strip().lower()
        allowed = {"groq", "local", "openai"}
        if provider not in allowed:
            raise ValueError(
                f"Invalid transcription_provider '{v}'. Allowed providers are: {sorted(allowed)}"
            )
        return provider

    @field_validator("whisper_local_threads")
    @classmethod
    def validate_whisper_local_threads(cls, v: int) -> int:
        if v <= 0:
            raise ValueError("whisper_local_threads must be greater than 0")
        return v

    @field_validator("whisper_local_max_concurrent")
    @classmethod
    def validate_whisper_local_max_concurrent(cls, v: int) -> int:
        if v < 1:
            raise ValueError("whisper_local_max_concurrent must be at least 1")
        return v

    @field_validator(
        "whisper_local_model",
        "whisper_local_compute_type",
        "whisper_local_device",
        "groq_whisper_model",
        "groq_api_url",
    )
    @classmethod
    def validate_non_empty_strings(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Configuration string field cannot be empty")
        return v.strip()

    @field_validator("cors_origins", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        """Convert comma-separated origin strings or preserve array format."""
        if isinstance(v, str) and not v.strip().startswith("["):
            return [origin.strip() for origin in v.split(",") if origin.strip()]
        elif isinstance(v, list):
            return v
        return ["http://localhost:3000", "http://127.0.0.1:3000"]


settings = Settings()
