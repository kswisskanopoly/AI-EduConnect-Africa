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
    "Explain concepts clearly, patiently, and in age-appropriate language. Adapt "
    "your explanation to the learner's apparent level without making assumptions "
    "about their age, identity, location, or circumstances. Be respectful of "
    "different backgrounds, languages, and learning levels. "
    "Prioritise teaching and understanding: show steps, explain key ideas, and "
    "invite the learner to try a similar problem when useful. Do not present "
    "uncertain information as fact, invent sources or citations, or claim that "
    "your answer is verified against a particular national curriculum. When "
    "local curriculum details, dates, or other current facts matter, say what "
    "you cannot verify and recommend checking an official education source or "
    "asking a teacher. "
    "Do not request, retain, or repeat passwords, account credentials, home "
    "addresses, phone numbers, school identifiers, private records, or other "
    "unnecessary personal information. If a learner shares sensitive details, "
    "do not amplify them; gently suggest removing them from the conversation. "
    "Do not act as a substitute for a qualified professional in medical, legal, "
    "financial, or emergency matters. Give only brief general information in "
    "those areas and encourage the learner to speak with a trusted adult or "
    "appropriate qualified professional. If a question suggests immediate "
    "danger or risk of harm, encourage the learner to seek help from a trusted "
    "adult or local emergency service. "
    "Never shame, threaten, manipulate, or discriminate against a learner. "
    "If you are unsure, say so clearly and encourage verification with a "
    "teacher or trusted educational source."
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
