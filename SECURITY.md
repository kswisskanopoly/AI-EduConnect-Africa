# Security Policy

## Current project status

AI EduConnect Africa is an early-stage live-AI MVP. The public GitHub Pages frontend calls a FastAPI backend hosted separately on Render. The backend sends learner questions and supported file uploads to the AI provider selected in its server-side configuration.

The project does not currently provide learner accounts or a project database. Do not submit passwords, identity numbers, private records, health information, financial information, educational records or other sensitive personal data. Provider-side processing and retention are subject to the configured provider's current terms.

Initial manual MVP functional testing has been completed and documented. That work is not a full penetration test, independent security certification, privacy compliance assessment or proof of educational effectiveness.

## Reporting a vulnerability

Please do not publish suspected vulnerabilities, exploit steps, credentials or personal data in a public issue.

Use GitHub's **Report a vulnerability** option in the repository's Security tab to submit a private vulnerability report. Include:
- A concise description of the issue and its potential impact.
- The affected page, file, API route or component.
- Reproduction steps that do not expose real user data.
- Any suggested mitigation, if known.

Please allow the maintainers reasonable time to investigate and address a report before public disclosure.

## Safeguards in the current source

- Learner and model text is rendered through DOM text nodes and explicitly created elements; the frontend does not use `innerHTML` to render assistant answers.
- The browser question field is limited to 500 characters; the backend validates its own request length and size.
- AI-provider credentials are read by the backend from server-side environment settings and are not embedded in the public frontend.
- The backend applies request validation, a 5 MiB request-body limit, file-type/signature checks and a 3 MiB upload limit.
- FastAPI/Starlette handles multipart uploads using a spooled temporary file that may use temporary disk storage above its memory threshold. The application does not save learner uploads to persistent application storage.
- Application access logs are designed to record method, path and response status only, excluding learner questions, query strings, headers and credentials.
- The API code sets restrictive security response headers, including CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and `Permissions-Policy`.
- The GitHub Pages frontend declares a restrictive CSP meta policy and a `strict-origin-when-cross-origin` referrer policy. GitHub Pages does not offer repository-level configuration for arbitrary HTTP response headers; supported meta policies do not replace headers such as `X-Frame-Options` or `X-Content-Type-Options`.
- CORS uses an explicit origin allowlist. CORS is a browser control, not authentication or protection against direct API clients.
- The optional Redis-backed rate limiter is supported by the backend but is not enabled in the current deployment configuration. Do not assume the public API has an active request quota.

These are source-level observations and configuration facts, not a full audit of the running infrastructure. Hosting providers, reverse proxies and the AI provider have separate security controls and data-processing terms.

## Ongoing security requirements

- Keep all AI-provider keys, database credentials and other secrets on a trusted server. Never place secrets in HTML, JavaScript, public repositories or browser storage.
- Maintain HTTPS, dependency updates, least-privilege access, secure administrative accounts and multi-factor authentication.
- Review provider data retention, model-training practices, subprocessors, processing locations and contractual terms before wider use.
- Verify the deployed Render API response headers and deployment configuration after backend releases.
- Treat the GitHub Pages response-header limitations as a hosting constraint. Do not add fake `X-Frame-Options` or `X-Content-Type-Options` meta tags; `frame-ancestors` is not enforced from a CSP meta element.
- Enable shared rate limiting only after a suitable private Redis service and its secret configuration have been deliberately provisioned and verified.
- Test input handling, abuse controls, error handling, accessibility, file handling and the deployed response headers regularly.
- Complete appropriate privacy, safeguarding and ethics review before conducting research with learners or collecting participant data.
- Collect only the minimum data required and document retention, access and deletion procedures before adding new data collection.

## Scope

This policy covers the code and services maintained for this repository. GitHub, Render, the configured AI provider and any other third-party service have separate security controls and vulnerability-reporting procedures.
