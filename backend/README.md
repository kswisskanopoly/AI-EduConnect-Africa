# Python Backend Foundation

This directory contains a separate Python API foundation for AI EduConnect Africa. It is additive: it does not replace or modify the existing static website in the repository root.

## Current scope

- FastAPI application with a health endpoint (`GET /health`).
- Assistant capability-status endpoint (`GET /api/v1/assistant/status`).
- Validated assistant request boundary (`POST /api/v1/assistant/respond`).
- Environment-based configuration preparation for a future OpenAI integration.
- Automated tests for health, status, request validation, and AI configuration.
- No live AI model calls, user accounts, database, or learner records are included.

The existing `index.html` learning assistant remains the current browser-based demonstration. This backend is not connected to the public website.

## Assistant request boundary

Send a JSON request to `POST /api/v1/assistant/respond`:

```json
{
  "question": "Explain photosynthesis in simple terms."
}
```

The question must contain 1–1,000 characters after surrounding whitespace is removed. Invalid requests receive HTTP 422. A valid request currently receives HTTP 503 because no AI provider is connected. The API does not invent an answer or send the question to an external service.

## AI provider configuration preparation

The backend reads these environment variables through `app.settings.load_ai_settings()`:

| Variable | Purpose |
| --- | --- |
| `AI_PROVIDER` | Defaults to `none`; use `openai` only after an integration is reviewed |
| `OPENAI_API_KEY` | Private API credential; never commit or print it |
| `OPENAI_MODEL` | Model identifier selected for the approved integration |

A safe template is provided in `.env.example`. For local development, copy it to `.env` and keep the real values only in that private local file. The existing `.gitignore` excludes `.env` files.

Example local setup:

```bash
cp .env.example .env
```

Keep `AI_PROVIDER=none` until the actual provider client, error handling, privacy controls, and tests have been implemented and reviewed. Configuration being present does not mean the assistant is live: the current endpoint remains unavailable and makes no external AI requests. Do not paste API keys into GitHub, issues, pull requests, or chat.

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
- This stage only prepares configuration; it does not install an AI SDK or call an external model.
- This development server is not a production deployment.
- Do not connect the public website to this API until CORS, authentication requirements (if any), rate limiting, input handling, logging, privacy, hosting, and security controls have been reviewed and tested.
- The status endpoint intentionally reports that live AI is not connected.
