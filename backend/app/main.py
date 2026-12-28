"""Backend foundation for AI EduConnect Africa.

The assistant request endpoint validates learner input and calls only the
explicitly selected, server-configured AI provider.
"""

from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import JSONResponse
from redis.asyncio import Redis
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from app.providers import ProviderNotConfigured, ProviderTimeout, ProviderUnavailable, generate_answer, generate_answer_with_file
from app.rate_limit import enforce_assistant_rate_limit, load_rate_limit_settings
from app.request_size import RequestSizeLimitMiddleware
from app.settings import load_ai_settings

logger = logging.getLogger("app.access")
error_logger = logging.getLogger("app.errors")

# Read immutable browser/API documentation settings once at application startup.
app_settings = load_ai_settings()


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Connect to shared rate-limit storage only when protection is enabled."""
    settings = load_rate_limit_settings()
    application.state.rate_limit_redis = None
    if settings.enabled:
        if not settings.redis_url:
            raise RuntimeError("RATE_LIMIT_ENABLED requires REDIS_URL.")
        redis_client = Redis.from_url(settings.redis_url, decode_responses=True)
        try:
            await redis_client.ping()
        except Exception:
            await redis_client.aclose()
            raise RuntimeError("Rate-limit storage is unavailable; refusing startup.") from None
        application.state.rate_limit_redis = redis_client
    try:
        yield
    finally:
        if application.state.rate_limit_redis is not None:
            await application.state.rate_limit_redis.aclose()


app = FastAPI(
    lifespan=lifespan,
    title="AI EduConnect Africa API",
    description=(
        "A separate backend for AI EduConnect Africa. It provides operational "
        "status and a validated assistant endpoint backed by an explicitly "
        "configured AI provider."
    ),
    version="0.3.0",
    docs_url="/docs" if app_settings.api_docs_enabled else None,
    redoc_url="/redoc" if app_settings.api_docs_enabled else None,
    openapi_url="/openapi.json" if app_settings.api_docs_enabled else None,
)

# Bound request bodies before parsing; CORS remains the outer middleware so
# browser clients also receive CORS headers on size-limit errors.
app.add_middleware(RequestSizeLimitMiddleware)

# Browser access is limited to explicitly configured origins. CORS is not
# authentication; deployment-level abuse controls are still required.
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(app_settings.cors_allowed_origins),
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
    max_age=600,
)


@app.middleware("http")
async def privacy_safe_access_log(request, call_next):
    """Log request metadata only; never log query strings, headers, or bodies."""
    response = await call_next(request)
    logger.info(
        "request method=%s path=%s status_code=%d",
        request.method,
        request.url.path,
        response.status_code,
    )
    return response


@app.middleware("http")
async def security_response_headers(request, call_next):
    """Add defensive browser security headers to every API response."""
    response = await call_next(request)
    # API responses are not intended to be rendered as active documents.
    # Keep the policy deliberately restrictive; do not add cross-origin
    # isolation headers here because the public frontend calls this API.
    response.headers["Content-Security-Policy"] = (
        "default-src 'none'; base-uri 'none'; form-action 'none'; "
        "frame-ancestors 'none'; object-src 'none'"
    )
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response


@app.exception_handler(Exception)
async def unexpected_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return a safe generic response without logging exception details."""
    error_logger.error(
        "Unhandled application error; exception_type=%s",
        type(exc).__name__,
    )
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An unexpected server error occurred. Please try again."},
    )


class HealthResponse(BaseModel):
    status: str
    service: str


class AssistantStatusResponse(BaseModel):
    available: bool
    live_ai_connected: bool
    provider_detected: str
    gemini_key_present: bool
    message: str


class AssistantRequest(BaseModel):
    """A learner question accepted by the assistant service."""

    model_config = ConfigDict(str_strip_whitespace=True)

    question: str = Field(
        min_length=1,
        max_length=1000,
        description="A learner's question, limited to 1,000 characters.",
    )



@app.post("/api/v1/assistant/respond-with-file", tags=["Assistant"])
async def assistant_respond_with_file(
    question: str = Form(default="Please explain this learning material in simple, step-by-step language.", min_length=1, max_length=1000),
    file: UploadFile = File(...),
    _: None = Depends(enforce_assistant_rate_limit),
) -> dict[str, str]:
    """Analyse a bounded upload using framework-managed temporary file storage.

    Do not create application-level persistent storage for learner uploads.
    """
    settings = load_ai_settings()
    allowed_types = {"application/pdf", "image/jpeg", "image/png", "image/webp"}
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=415, detail="Supported files are PDF, JPG, PNG, and WEBP.")
    content = await file.read(3 * 1024 * 1024 + 1)
    if len(content) > 3 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Please upload a file smaller than 3 MB.")
    signatures = {
        "application/pdf": content.startswith(b"%PDF-"),
        "image/jpeg": content.startswith(b"\xff\xd8\xff"),
        "image/png": content.startswith(b"\x89PNG\r\n\x1a\n"),
        "image/webp": len(content) >= 12 and content.startswith(b"RIFF") and content[8:12] == b"WEBP",
    }
    if not content or not signatures.get(file.content_type, False):
        raise HTTPException(status_code=415, detail="The file content does not match a supported file type.")
    if settings.provider != "gemini":
        raise HTTPException(status_code=503, detail="File analysis is currently available with the Gemini learning service.")
    try:
        answer = await generate_answer_with_file(question.strip(), file.content_type, content, settings)
    except ProviderNotConfigured:
        raise HTTPException(status_code=503, detail="The AI assistant is not configured yet.") from None
    except ProviderTimeout:
        raise HTTPException(status_code=504, detail="The AI service took too long to respond. Please try again.") from None
    except ProviderUnavailable:
        raise HTTPException(status_code=502, detail="The AI service could not analyse this file. Please try again.") from None
    return {"answer": answer}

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
    """Report provider configuration without making a network request."""
    settings = load_ai_settings()
    configured = settings.ai_configured
    return AssistantStatusResponse(
        available=configured,
        live_ai_connected=False,
        provider_detected=settings.provider,
        gemini_key_present=bool(settings.gemini_api_key),
        message=(
            "The selected AI provider is configured. Provider connectivity is "
            "checked only when a learner request is processed. This status check "
            "does not contact the provider. Connectivity is confirmed only after a learner request succeeds."
            if configured
            else "Live AI is not configured. No learner question is sent to an "
            "AI provider until valid server-side settings are supplied."
        ),
    )


@app.post("/api/v1/assistant/respond", tags=["Assistant"])
async def assistant_respond(
    request: AssistantRequest,
    _: None = Depends(enforce_assistant_rate_limit),
) -> dict[str, str]:
    """Generate a learner answer through the explicitly selected provider."""
    settings = load_ai_settings()
    try:
        answer = await generate_answer(request.question, settings)
    except ProviderNotConfigured:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="The AI assistant is not configured yet.",
        ) from None
    except ProviderTimeout:
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="The AI service took too long to respond. Please try again.",
        ) from None
    except ProviderUnavailable:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="The AI service is temporarily unavailable. Please try again.",
        ) from None

    return {"answer": answer}
