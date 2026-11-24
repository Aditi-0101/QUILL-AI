from fastapi import APIRouter
from pydantic import BaseModel, Field
from app.core.config import settings

router = APIRouter()


class HealthResponse(BaseModel):
    """Health check response schema."""

    app_name: str = Field(..., description="Application name")
    status: str = Field(..., description="API operational status")
    version: str = Field(..., description="API version")


@router.get(
    "",
    response_model=HealthResponse,
    summary="Health Check",
    description="Returns the application name, operational status, and active API version.",
)
def check_health() -> HealthResponse:
    """Return application name, status, and API version."""
    return HealthResponse(
        app_name=settings.app_name,
        status="healthy",
        version=settings.version,
    )

