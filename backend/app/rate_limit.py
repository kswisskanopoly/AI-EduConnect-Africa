"""Redis-backed request throttling for the assistant endpoint.

The limiter uses an atomic Redis counter so multiple API workers share one
rate-limit bucket. It deliberately does not trust X-Forwarded-For headers.
"""
from dataclasses import dataclass, field
import hashlib
import os

from fastapi import HTTPException, Request, status
from redis.exceptions import RedisError


@dataclass(frozen=True)
class RateLimitSettings:
    enabled: bool = False
    requests: int = 20
    window_seconds: int = 60
    redis_url: str | None = field(default=None, repr=False)


def load_rate_limit_settings(environ=None) -> RateLimitSettings:
    """Load and validate rate-limit configuration."""
    values = os.environ if environ is None else environ
    enabled_value = values.get("RATE_LIMIT_ENABLED", "false").strip().lower()
    if enabled_value not in {"true", "false", "1", "0", "yes", "no"}:
        raise ValueError("RATE_LIMIT_ENABLED must be a boolean value.")

    requests = int(values.get("RATE_LIMIT_REQUESTS", "20"))
    window_seconds = int(values.get("RATE_LIMIT_WINDOW_SECONDS", "60"))
    if requests < 1 or window_seconds < 1:
        raise ValueError("Rate-limit requests and window must be positive integers.")

    redis_url = values.get("REDIS_URL", "").strip() or None
    return RateLimitSettings(
        enabled=enabled_value in {"true", "1", "yes"},
        requests=requests,
        window_seconds=window_seconds,
        redis_url=redis_url,
    )


_INCREMENT_SCRIPT = """
local count = redis.call('INCR', KEYS[1])
if count == 1 then
    redis.call('EXPIRE', KEYS[1], ARGV[1])
end
local ttl = redis.call('TTL', KEYS[1])
return {count, ttl}
"""


async def enforce_assistant_rate_limit(request: Request) -> None:
    """Apply a shared fixed-window limit to one client address.

    When enabled, missing Redis configuration or a missing Redis connection
    fails closed with 503. The raw client address is hashed before key storage.
    """
    settings = load_rate_limit_settings()
    if not settings.enabled:
        return

    redis_client = getattr(request.app.state, "rate_limit_redis", None)
    if not settings.redis_url or redis_client is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Request protection is temporarily unavailable.",
        )

    client_host = request.client.host if request.client else "unknown"
    client_digest = hashlib.sha256(client_host.encode("utf-8")).hexdigest()
    key = f"ai-educonnect:rate-limit:assistant:{client_digest}"
    try:
        count, ttl = await redis_client.eval(
            _INCREMENT_SCRIPT,
            1,
            key,
            settings.window_seconds,
        )
    except RedisError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Request protection is temporarily unavailable.",
        ) from None
    if int(count) > settings.requests:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many requests. Please try again later.",
            headers={"Retry-After": str(max(1, int(ttl)))},
        )
