"""Backend foundation for AI EduConnect Africa.

The assistant request endpoint validates input but deliberately remains
unavailable until a reviewed AI provider integration is configured.
"""

from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI(
    title="AI EduConnect Africa API",
    description=(
        "A separate backend foundation for AI EduConnect Africa. "
        "It provides operational status and a validated assistant request "
        "boundary; live AI is not yet configured."
    ),
    version="0.2.0",
)


class HealthResponse(BaseModel):
    status: str
    service: str


class AssistantStatusResponse(BaseModel):
    available: bool
    live_ai_connected: bool
    message: str


class AssistantRequest(BaseModel):
    """A learner question accepted by the future assistant service."""

    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(
        min_length=1,
        max_length=1000,
        description="A learner's question, limited to 1,000 characters.",
    )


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


@app.post("/api/v1/assistant/respond", tags=["Assistant"])
async def assistant_respond(request: AssistantRequest) -> None:
    """Validate a question; return unavailable until a safe AI provider exists."""
    # Do not return fabricated answers or silently fall back to demo content.
    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=(
            "The AI assistant is not configured yet. "
            "No question has been sent to an AI provider."
        ),
    )
