"""Minimal, non-AI backend foundation for AI EduConnect Africa."""

from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(
    title="AI EduConnect Africa API",
    description=(
        "A separate backend foundation for the AI EduConnect Africa project. "
        "This initial version provides health and capability-status endpoints only."
    ),
    version="0.1.0",
)


class HealthResponse(BaseModel):
    status: str
    service: str


class AssistantStatusResponse(BaseModel):
    available: bool
    live_ai_connected: bool
    message: str


@app.get("/health", response_model=HealthResponse, tags=["Operations"])
async def health_check() -> HealthResponse:
    """Report whether the Python API process is responding."""
    return HealthResponse(status="ok", service="ai-educonnect-africa-api")


@app.get(
    "/api/v1/assistant/status",
    response_model=AssistantStatusResponse,
    tags=["Assistant"],
)
async def assistant_status() -> AssistantStatusResponse:
    """Describe the current integration state without implying live AI exists."""
    return AssistantStatusResponse(
        available=False,
        live_ai_connected=False,
        message=(
            "The backend foundation is running. Live AI integration has not "
            "been configured; the existing website prototype remains separate."
        ),
    )
