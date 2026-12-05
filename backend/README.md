# Python Backend Foundation

This directory contains a separate Python API foundation for AI EduConnect Africa. It is additive: it does not replace or modify the existing static website in the repository root.

## Current scope

- FastAPI application with a health endpoint (`GET /health`).
- Assistant capability-status endpoint (`GET /api/v1/assistant/status`).
- Validated assistant request boundary (`POST /api/v1/assistant/respond`).
- Automated tests for health, status, request validation, and the unconfigured-AI response.
- No live AI model, user accounts, database, learner records, or external API integration is included.

The existing `index.html` learning assistant remains the current browser-based demonstration. This backend is not connected to the public website.

## Assistant request boundary

Send a JSON request to `POST /api/v1/assistant/respond`:

```json
{
  "question": "Explain photosynthesis in simple terms."
}
```

The question must contain 1–1,000 characters after surrounding whitespace is removed. Invalid requests receive HTTP 422. A valid request currently receives HTTP 503 because no AI provider is configured. The API does not invent an answer or send the question to an external service.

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
- This development server is not a production deployment.
- Do not connect the public website to this API until CORS, authentication requirements (if any), rate limiting, input handling, logging, privacy, hosting, and security controls have been reviewed and tested.
- The status endpoint intentionally reports that live AI is not connected.
