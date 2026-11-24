import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.core.config import settings

client = TestClient(app)


def test_root_endpoint():
    """Verify that the root endpoint returns a 200 status and correct welcome payload."""
    response = client.get("/")
    assert response.status_code == 200

    data = response.json()
    assert data["app_name"] == settings.app_name
    assert "Welcome to the QUILL AI API" in data["message"]
    assert data["version"] == settings.version
    assert data["docs_url"] == "/docs"
    assert data["health_url"] == f"{settings.api_v1_prefix}/health"


def test_health_endpoint():
    """Verify that the health-check endpoint returns 200 and operational status."""
    response = client.get(f"{settings.api_v1_prefix}/health")
    assert response.status_code == 200

    data = response.json()
    assert data["app_name"] == settings.app_name
    assert data["status"] == "healthy"
    assert data["version"] == settings.version


def test_cors_preflight_allowed_origin():
    """Verify that preflight CORS requests from configured frontend origins are allowed."""
    origin = "http://localhost:3000"
    response = client.options(
        f"{settings.api_v1_prefix}/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "Content-Type",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin
    assert "GET" in response.headers.get("access-control-allow-methods", "")


def test_cors_direct_request_allowed_origin():
    """Verify that standard GET requests from the frontend origin receive CORS headers."""
    origin = "http://localhost:3000"
    response = client.get(
        f"{settings.api_v1_prefix}/health",
        headers={"Origin": origin},
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin


def test_configuration_defaults():
    """Verify that default settings load as expected."""
    assert settings.app_name == "QUILL AI"
    assert settings.environment == "development"
    assert settings.api_v1_prefix == "/api/v1"
    assert "http://localhost:3000" in settings.cors_origins

