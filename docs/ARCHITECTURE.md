# System Architecture

**Current state:** Static website connected to a separate FastAPI assistant backend  
**Status:** Live-AI integration implemented; Phase 3 learner testing and quality assurance is the next milestone

## 1. Current architecture

The public website is hosted on GitHub Pages. Its browser-based Learning Assistant calls a separately hosted FastAPI service on Render.

```text
Learner
  |
  v
GitHub Pages website
  |-- index.html (HTML and responsive CSS)
  |-- js/assistant.js (chat interface and API request)
  |
  | HTTPS POST /api/v1/assistant/respond
  v
Render-hosted FastAPI backend
  |-- Request validation (question field, length limits)
  |-- CORS allowlist and request-size protection
  |-- Privacy-conscious application logging
  |-- Provider selection from server-side environment
  |
  v
Configured AI provider
  |-- Gemini adapter
  |-- OpenAI adapter
  |
  v
Generated answer returned to the website
```

The browser does not contain the provider API key. The backend reads credentials and provider selection from its server-side environment. The repository supports Gemini and OpenAI adapters; the active deployment provider is determined by the Render environment configuration.

## 2. Request and response flow

1. A learner enters a question in the website assistant.
2. `js/assistant.js` sends a JSON request containing the `question` field to the Render endpoint.
3. FastAPI validates the request and applies the configured request protections.
4. The backend dispatches the question to the explicitly selected and configured provider.
5. The backend returns an answer or a safe error response.
6. The browser displays the answer as text in the chat interface.

The API endpoint is `POST /api/v1/assistant/respond`. The question is limited to 1,000 characters by the backend request model; the current browser input also has a 500-character limit.

## 3. Backend capabilities

The backend currently includes:
- FastAPI health and assistant endpoints.
- Gemini and OpenAI provider adapters selected through server-side settings.
- Learner-oriented instructions for clear, age-aware educational explanations.
- Request validation and a 16 KiB HTTP body limit.
- Configurable CORS origins.
- Privacy-conscious application logs that avoid recording learner question bodies.
- Defensive API response headers and safe provider error handling.
- Optional Redis-backed rate limiting, disabled unless deliberately configured.

These controls are implementation features, not proof of a completed security audit or a guarantee against abuse.

## 4. Data and privacy boundaries

- The project does not currently implement learner accounts or a project database.
- Questions submitted through the assistant are sent from the website to the backend and then to the configured AI provider for response generation.
- Provider credentials are intended to remain in the backend hosting environment, never in browser JavaScript or public repository files.
- Do not submit passwords, personal identifiers, private records or other sensitive information.
- Hosting platforms and external AI providers may have their own processing and retention practices; these must be reviewed before wider deployment.
- Any future storage, analytics or account feature requires a documented purpose, access model, retention period, deletion process and appropriate consent.

## 5. Responsible AI and safeguarding

The backend includes educational instructions that encourage clear explanations, uncertainty disclosure, verification with trusted sources and care around sensitive personal information. These instructions are safeguards, not a substitute for human oversight, curriculum validation, professional advice or child safeguarding procedures.

Before research or testing involving minors, establish the required ethics review, informed consent/assent, safeguarding arrangements and data-protection plan.

## 6. Phase 3 quality assurance

The next milestone is structured testing across:
- Subjects: Mathematics, English, Biology, Chemistry, Physics, Business Studies and Civic Education.
- Learner levels: secondary, polytechnic and university.
- Quality dimensions: factual accuracy, clarity, age-appropriateness, safety, bias, usability, accessibility, mobile behaviour and low-bandwidth performance.

Record test prompts, expected outcomes, observed results, defects and fixes. A successful integration test does not establish broad educational effectiveness or production readiness.

## 7. Deployment

- Website: GitHub Pages.
- API: Render-hosted FastAPI service.
- The website calls the API over HTTPS.
- Changes to hosting, CORS or API configuration must preserve the existing working website and keep secrets out of the repository.

Any hosting migration must be reviewed and tested separately before changing the current deployment.
