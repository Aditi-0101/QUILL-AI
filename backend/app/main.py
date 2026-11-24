from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.routes import api_router


def create_application() -> FastAPI:
    """Factory function to build and configure the FastAPI application."""
    application = FastAPI(
        title=settings.app_name,
        version=settings.version,
        debug=settings.debug,
        description="Backend API services for QUILL AI — The Enchanted Desk.",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url=f"{settings.api_v1_prefix}/openapi.json",
    )

    # Configure CORS for Next.js frontend communication
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Mount API routers (e.g. /api/v1/health)
    application.include_router(api_router, prefix=settings.api_v1_prefix)

    # Root welcome endpoint
    @application.get("/", tags=["root"], summary="API Root Welcome")
    def read_root():
        """Welcome endpoint returning API metadata and links."""
        return {
            "app_name": settings.app_name,
            "message": "Welcome to the QUILL AI API — The Enchanted Desk",
            "version": settings.version,
            "docs_url": "/docs",
            "health_url": f"{settings.api_v1_prefix}/health",
        }

    return application


app = create_application()

