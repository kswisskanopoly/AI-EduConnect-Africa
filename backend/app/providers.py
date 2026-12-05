"""OpenAI Responses API adapter with bounded requests and safe errors."""

from openai import APIConnectionError, APIStatusError, APITimeoutError, AsyncOpenAI

from app.settings import AISettings


class ProviderNotConfigured(Exception):
    """Raised when the OpenAI provider is not fully configured."""


class ProviderTimeout(Exception):
    """Raised when the provider does not respond within the configured timeout."""


class ProviderUnavailable(Exception):
    """Raised for provider/network errors or unusable provider output."""


EDUCATION_INSTRUCTIONS = (
    "You are AI EduConnect Africa, an educational assistant for African learners. "
    "Explain concepts clearly using age-appropriate language. Be respectful of "
    "different backgrounds and learning levels. If you are unsure, say so and "
    "encourage the learner to verify important information with a teacher or "
    "trusted educational source. Do not ask for passwords, account credentials, "
    "home addresses, or other unnecessary personal information."
)


async def generate_answer(question: str, settings: AISettings) -> str:
    """Send one validated learner question to OpenAI and return plain text.

    The API key is supplied directly from server-side settings. It is never
    included in logs, response bodies, or exception messages.
    """
    if not settings.openai_configured:
        raise ProviderNotConfigured

    client = AsyncOpenAI(
        api_key=settings.openai_api_key,
        timeout=20.0,
        max_retries=0,
    )
    try:
        response = await client.responses.create(
            model=settings.openai_model,
            instructions=EDUCATION_INSTRUCTIONS,
            input=question,
            max_output_tokens=500,
        )
        answer = (response.output_text or "").strip()
        if not answer:
            raise ProviderUnavailable
        return answer[:4000]
    except APITimeoutError as exc:
        raise ProviderTimeout from exc
    except (APIConnectionError, APIStatusError) as exc:
        raise ProviderUnavailable from exc
    finally:
        await client.close()
