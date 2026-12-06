"""Environment-based AI provider and browser-origin configuration.

This module only reads configuration. It does not make network requests or
send learner questions to an AI provider.
"""

from collections.abc import Mapping
from dataclasses import dataclass, field
import os
from urllib.parse import urlsplit


DEFAULT_CORS_ALLOWED_ORIGINS = ("https://kswisskanopoly.github.io",)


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
    """Non-network configuration for a future AI provider integration."""

    provider: str = "none"
    openai_api_key: str | None = field(default=None, repr=False)
    openai_model: str | None = None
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


def load_ai_settings(
    environ: Mapping[str, str] | None = None,
) -> AISettings:
    """Load AI and CORS settings without exposing secrets."""
    values = os.environ if environ is None else environ
    provider = values.get("AI_PROVIDER", "none").strip().lower() or "none"
    api_key = values.get("OPENAI_API_KEY", "").strip() or None
    model = values.get("OPENAI_MODEL", "").strip() or None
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
        openai_api_key=api_key,
        openai_model=model,
        cors_allowed_origins=origins,
        api_docs_enabled=docs_enabled,
    )
