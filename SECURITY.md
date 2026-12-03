# Security Policy

## Project status

AI EduConnect Africa is an early-stage, static website prototype. The learning assistant currently returns prepared responses in the browser; it is not connected to a live AI service, account system, database, or server-side API.

The demo is not intended to collect, store, or process personal information. Visitors should not enter personal, private, financial, educational-record, health, or other sensitive information.

## Reporting a vulnerability

Please do not publish suspected vulnerabilities, exploit steps, credentials, or personal data in a public issue.

Use GitHub's **Report a vulnerability** option in the repository's Security tab to submit a private vulnerability report. Include:
- A concise description of the issue and its potential impact.
- The affected page, file, or component.
- Reproduction steps that do not expose real user data.
- Any suggested mitigation, if known.

Please allow the maintainers reasonable time to investigate and address a report before public disclosure.

## Current safeguards observed in the prototype

- User-entered chat text is rendered with the DOM `textContent` property rather than interpreted as HTML.
- The chat input is limited to 500 characters.
- No browser-side AI provider key or other API secret was found in the reviewed `index.html`.
- A `strict-origin-when-cross-origin` referrer policy is declared in the page.

These observations describe the checked source file only; they are not a full security audit or a guarantee about the deployed website.

## Before production deployment

- Keep all AI-provider keys, database credentials, and other secrets on a trusted server. Never place secrets in HTML, JavaScript, public repositories, or browser storage.
- If a live AI service is added, route requests through a server-side endpoint. Validate input, enforce request-size limits, rate-limit usage, apply abuse controls, and avoid logging sensitive prompts.
- Configure and verify HTTP response headers at the hosting layer: a restrictive Content-Security-Policy, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security` (HTTPS only), `Referrer-Policy: strict-origin-when-cross-origin`, and an appropriate `Permissions-Policy`.
- Build the Content-Security-Policy around the site's actual scripts, styles, fonts, and connections. Prefer external scripts/styles and nonces or hashes; do not blindly add `unsafe-eval` or broad wildcard sources.
- Use HTTPS, keep dependencies and hosting configuration updated, and restrict administrative access with multi-factor authentication.
- Add a clear privacy notice and data-retention policy before collecting any user information.
- Test input handling, access controls, rate limits, error handling, accessibility, and the deployed response headers before launch.
- Review any third-party integrations and collect only the minimum data required.

## Scope

This policy covers the code and services maintained for this repository. A third-party hosting provider, external service, or integration may have separate security controls and reporting procedures.
