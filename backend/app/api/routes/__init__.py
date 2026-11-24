from fastapi import APIRouter
from app.api.routes.health import router as health_router
from app.api.routes.recordings import router as recordings_router
from app.api.routes.transcriptions import router as transcriptions_router

api_router = APIRouter()
api_router.include_router(health_router, prefix="/health", tags=["health"])
api_router.include_router(recordings_router, prefix="/recordings", tags=["recordings"])
api_router.include_router(transcriptions_router, prefix="/transcriptions", tags=["transcriptions"])

