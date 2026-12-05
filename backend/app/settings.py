"""Environment-based AI provider configuration.

This module only reads configuration. It does not make network requests or
send learner questions to an AI provider.
"""

from dataclasses import dataclass, field
import os
from collections.abc import Mapping


@dataclass(frozen=True)
class AISettings:
    """Non-network configuration for a future AI provider integration."""

    provider: str = "none"
    openai_api_key: str | None = field(default=None, repr=False)
    openai_model: str | None = None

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
    """Load AI settings from environment variables without exposing secrets."""
    values = os.environ if environ is None else environ
    provider = values.get("AI_PROVIDER", "none").strip().lower() or "none"
    api_key = values.get("OPENAI_API_KEY", "").strip() or None
    model = values.get("OPENAI_MODEL", "").strip() or None

    return AISettings(
        provider=provider,
        openai_api_key=api_key,
        openai_model=model,
    )
