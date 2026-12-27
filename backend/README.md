# Python Backend Foundation

This directory contains the FastAPI backend used by the AI EduConnect Africa website. The public GitHub Pages site calls this API for live AI assistant responses; the backend is deployed separately on Render.

## Current scope

- FastAPI application with a health endpoint (`GET /health`).
- Assistant capability-status endpoint (`GET /api/v1/assistant/status`).
- Validated assistant request boundary (`POST /api/v1/assistant/respond`).
- Bounded PDF/image analysis endpoint (`POST /api/v1/assistant/respond-with-file`) for Gemini; supported files are PDF, JPG, PNG, and WEBP up to 3 MiB, handled through FastAPI/Starlette's spooled temporary upload file, which may use temporary disk storage above the framework's memory threshold; the application does not save uploads to persistent application storage.
- Environment-based provider selection for server-side Gemini and OpenAI integrations.
- Strict CORS allowlist for the published GitHub Pages origin; additional origins must be explicitly configured.
- HTTP request-body limit of 5 MiB, enforced before application parsing; file uploads are separately limited to 3 MiB.
- Privacy-safe access logging that records method, path, and status only; learner content, query strings, headers, and credentials are excluded.
- Automated tests for health, status, request validation, and AI configuration.
- Gemini and OpenAI provider adapters; automated tests use mocked responses and do not make paid API calls.
- No user accounts, database, or learner records are included.

The website chat client in `js/assistant.js` sends learner questions to `POST /api/v1/assistant/respond`. Learners can also attach one supported PDF or image to `POST /api/v1/assistant/respond-with-file`; this endpoint is Gemini-only, validates MIME type and file signatures, uses framework-managed spooled temporary storage, and does not save uploads to persistent application storage. The backend routes requests to the provider selected in its server-side environment. The website does not contain provider credentials.

## Assistant request boundary

Send a JSON request to `POST /api/v1/assistant/respond`:

```json
{
  "question": "Explain photosynthesis in simple terms."
}
```

The question must contain 1–1,000 characters after surrounding whitespace is removed. The file-analysis endpoint accepts one PDF or image file up to 3 MiB; the multipart request is bounded by a 5 MiB middleware limit. Invalid requests receive HTTP 422. A valid request is sent to the provider selected in the server-side environment. The Gemini adapter calls Gemini `generateContent`; the OpenAI adapter uses the OpenAI Responses API. If the selected provider is not configured, the backend returns HTTP 503. Provider timeouts return HTTP 504; provider/network failures return HTTP 502. Provider error details and credentials are not returned to learners. Unexpected application errors return a generic HTTP 500 response without internal exception messages or file paths.

## API documentation exposure

FastAPI interactive documentation (`/docs`), ReDoc (`/redoc`), and the OpenAPI schema (`/openapi.json`) are enabled by default for local development. Set `API_DOCS_ENABLED=false` in the production hosting environment to disable all three routes. The setting accepts explicit true/false values (also `1`/`0`, `yes`/`no`, and `on`/`off`); invalid values stop configuration loading rather than being silently interpreted. Disabling documentation does not change the health or assistant API routes.

## AI provider configuration preparation

The backend reads these environment variables through `app.settings.load_ai_settings()`:

| Variable | Purpose |
| --- | --- |
| `AI_PROVIDER` | Selects the provider, for example `gemini` or `openai`; `none` disables provider requests |
| `GEMINI_API_KEY` | Private Gemini API credential; never commit or print it |
| `GEMINI_MODEL` | Gemini model identifier |
| `OPENAI_API_KEY` | Private OpenAI API credential; never commit or print it |
| `OPENAI_MODEL` | OpenAI model identifier |
| `CORS_ALLOWED_ORIGINS` | Comma-separated list of exact browser origins allowed to read API responses; defaults to the GitHub Pages site origin and rejects `*` |

A safe template is provided in `.env.example`. For local development, copy it to `.env` and keep the real values only in that private local file. The existing `.gitignore` excludes `.env` files.

Example local setup:

```bash
cp .env.example .env
```

The provider adapters require server-side environment configuration. Set `AI_PROVIDER` to the intended provider and supply its matching credential and model settings only in the hosting provider's secret/environment settings or a private local `.env` file. Never commit a real key or paste it into GitHub, issues, pull requests, or chat. A configured status is not a connectivity test; a real request is needed to verify provider connectivity and may incur provider charges. Never commit a real key or paste it into GitHub, issues, pull requests, or chat. A configured status is not a connectivity test; the first real learner request will use the configured model and may incur API charges.

## Requirements

- Python 3.10 or newer.
- pip.

## Run locally

From the repository root:

```bash
cd backend
python -m venv .venv
```

Activate the environment:

```bash
# Linux / macOS
source .venv/bin/activate

# Windows PowerShell
.venv\\Scripts\\Activate.ps1
```

Install dependencies and start the development server:

```bash
python -m pip install -r requirements.txt
uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000/health` for the health response and `http://127.0.0.1:8000/docs` for the interactive API documentation.

## Run tests

From the `backend/` directory:

```bash
python -m pytest -q
```

## Safety and deployment notes

- Do not commit API keys, passwords, tokens, personal learner data, or `.env` files.
- Never paste an API key into a public GitHub file or chat.
- The settings object hides the API key from its normal string representation.
- The OpenAI SDK uses the Responses API with a 20-second request timeout and automatic retries disabled for predictable request handling.
- Automated provider tests use fake clients; they do not contact OpenAI or require an API key.
- Real requests can incur API charges when a valid key and model are configured.
- This development server is not a production deployment.
- CORS allows only the exact origin list in `CORS_ALLOWED_ORIGINS`; it is a browser policy, not authentication or protection against direct API clients.
- Only `GET` and `POST` methods and the `Content-Type` request header are allowed by CORS.
- Configure any additional production website origin explicitly in the hosting environment; never use `*`.
- Logging, privacy, hosting and other production security controls require ongoing review now that the public website is connected to the backend.
- The assistant status endpoint reports configuration information; it does not make a provider network request and must not be treated as a live connectivity test.

## Shared rate limiting and abuse protection

The assistant response endpoint supports an optional Redis-backed fixed-window rate limit. It is disabled by default for local development. To enable it in a deployment, provision a private, shared Redis service and set:

| Variable | Purpose |
| --- | --- |
| `RATE_LIMIT_ENABLED` | Set to `true` to enforce the shared limiter; defaults to `false` |
| `RATE_LIMIT_REQUESTS` | Maximum assistant requests per client address per window; defaults to `20` |
| `RATE_LIMIT_WINDOW_SECONDS` | Fixed-window duration; defaults to `60` seconds |
| `REDIS_URL` | Private Redis connection URL; required when rate limiting is enabled |

When enabled, the API checks Redis at startup and refuses to start if the shared store is unavailable. Requests above the configured limit receive HTTP 429 with a `Retry-After` header. If Redis becomes unavailable while serving requests, the endpoint fails closed with HTTP 503 rather than silently disabling protection. Redis increments are atomic and shared across application workers. Client addresses are hashed before being used in Redis keys.

The limiter uses the direct network peer address and does not trust caller-supplied `X-Forwarded-For` headers. Behind a reverse proxy or Cloudflare, configure and validate trusted-proxy client-IP handling before production; otherwise requests may be grouped under the proxy address. Do not blindly trust forwarded headers from arbitrary clients.

This is one layer of abuse protection, not user authentication, a guarantee against distributed abuse, or a substitute for platform-level firewall/WAF controls, request-size limits, monitoring, and cost controls. Keep rate limiting disabled until a shared Redis service and trusted deployment network are configured. The default local/test configuration makes no Redis connection.


## HTTP request-size protection

The API rejects HTTP request bodies larger than **5 MiB (5,242,880 bytes)** with HTTP 413 before passing the body to route handlers. The limit is checked against the declared Content-Length when present and against the actual streamed body, so clients cannot bypass it by omitting or understating that header. Request bodies are buffered only up to the configured limit. The file-analysis route applies a stricter 3 MiB per-file limit. This protects the backend from unexpectedly large payloads; it does not replace edge-level limits at the hosting provider or a WAF.


## Backend security response headers

The API adds these defensive headers to successful and error responses:

- `X-Content-Type-Options: nosniff` prevents browsers from guessing a different content type.
- `X-Frame-Options: DENY` prevents the API responses from being framed by browsers.
- `Referrer-Policy: strict-origin-when-cross-origin` limits referrer details sent to other origins.
- `Permissions-Policy: camera=(), microphone=(), geolocation=()` disables access to these browser capabilities for API responses.

These headers apply to the Python backend only. They do not configure headers for the separate GitHub Pages website or its hosting/CDN. The API does not set HSTS because HTTPS termination and transport-security policy must be configured and verified at the deployment edge. A Content Security Policy for HTML documents should be configured on the website host rather than applied indiscriminately to JSON API responses.

## Safe error responses

Unexpected application errors return HTTP 500 with the generic message `An unexpected server error occurred. Please try again.` Internal exception messages, stack traces, file paths, and credentials are not included in the learner-facing response. The application error logger records a static event message and exception class name only; it does not log the exception message or traceback. Expected provider errors retain their specific safe HTTP 502, 503, and 504 responses.

## Privacy-safe request logging

The application access logger records only the HTTP method, URL path, and response status code. It deliberately excludes query strings, request and response bodies, authorization headers, cookies, client IP addresses, learner questions, and provider credentials. Do not add request-body or full-header logging to this service. Hosting platforms and reverse proxies may maintain separate access logs, so review their retention and redaction settings before production.
