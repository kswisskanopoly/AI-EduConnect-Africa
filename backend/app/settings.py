"""Environment-based AI provider and browser-origin configuration.

This module only reads configuration. It does not make network requests or
send learner questions to an AI provider.
"""

from collections.abc import Mapping
from dataclasses import dataclass, field
import os
from urllib.parse import urlsplit


DEFAULT_CORS_ALLOWED_ORIGINS = ("https://kswisskanopoly.github.io",)
DEFAULT_GEMINI_MODEL = "gemini-2.5-flash"


def parse_allowed_origins(value: str) -> tuple[str, ...]:
    """Parse a strict comma-separated list of HTTP(S) origins.

    Wildcards, credentials, paths, query strings, and fragments are rejected.
    An empty value disables cross-origin browser access.
    """
    origins: list[str] = []
    for item in value.split(","):
        candidate = item.strip()
        if not candidate:
            continue
        if candidate == "*" or "://" not in candidate:
            raise ValueError("CORS origins must be explicit HTTP(S) origins.")
        parsed = urlsplit(candidate)
        if (
            parsed.scheme not in {"http", "https"}
            or not parsed.netloc
            or parsed.username is not None
            or parsed.password is not None
            or parsed.path not in {"", "/"}
            or parsed.query
            or parsed.fragment
            or "*" in parsed.netloc
        ):
            raise ValueError("CORS origins must be explicit HTTP(S) origins.")
        origin = f"{parsed.scheme}://{parsed.netloc}"
        if origin not in origins:
            origins.append(origin)
    return tuple(origins)


def parse_bool(value: str, *, setting_name: str) -> bool:
    """Parse an explicit environment boolean without silently guessing."""
    normalized = value.strip().lower()
    if normalized in {"1", "true", "yes", "on"}:
        return True
    if normalized in {"0", "false", "no", "off"}:
        return False
    raise ValueError(f"{setting_name} must be set to true or false.")


@dataclass(frozen=True)
class AISettings:
    """Server-side configuration for the selected AI provider."""

    provider: str = "none"
    openai_api_key: str | None = field(default=None, repr=False)
    openai_model: str | None = None
    gemini_api_key: str | None = field(default=None, repr=False)
    gemini_model: str = DEFAULT_GEMINI_MODEL
    cors_allowed_origins: tuple[str, ...] = DEFAULT_CORS_ALLOWED_ORIGINS
    api_docs_enabled: bool = True

    @property
    def openai_configured(self) -> bool:
        """Return true only when all required OpenAI settings are present."""
        return (
            self.provider == "openai"
            and bool(self.openai_api_key)
            and bool(self.openai_model)
        )

    @property
    def gemini_configured(self) -> bool:
        """Return true only when Gemini is selected and its key is present."""
        return self.provider == "gemini" and bool(self.gemini_api_key)

    @property
    def ai_configured(self) -> bool:
        """Return whether the selected provider has its required settings."""
        return self.openai_configured or self.gemini_configured


def load_ai_settings(
    environ: Mapping[str, str] | None = None,
) -> AISettings:
    """Load AI and CORS settings without exposing secrets."""
    values = os.environ if environ is None else environ
    provider = values.get("AI_PROVIDER", "none").strip().lower() or "none"
    openai_api_key = values.get("OPENAI_API_KEY", "").strip() or None
    openai_model = values.get("OPENAI_MODEL", "").strip() or None
    gemini_api_key = values.get("GEMINI_API_KEY", "").strip() or None
    gemini_model = (
        values.get("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip()
        or DEFAULT_GEMINI_MODEL
    )
    origins = parse_allowed_origins(
        values.get(
            "CORS_ALLOWED_ORIGINS",
            ",".join(DEFAULT_CORS_ALLOWED_ORIGINS),
        )
    )
    docs_enabled = parse_bool(
        values.get("API_DOCS_ENABLED", "true"),
        setting_name="API_DOCS_ENABLED",
    )

    return AISettings(
        provider=provider,
        openai_api_key=openai_api_key,
        openai_model=openai_model,
        gemini_api_key=gemini_api_key,
        gemini_model=gemini_model,
        cors_allowed_origins=origins,
        api_docs_enabled=docs_enabled,
    )
