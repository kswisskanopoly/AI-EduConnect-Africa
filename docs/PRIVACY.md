# Privacy and Data Governance Principles

**Status:** Project principles and future requirements; not a legal compliance certification or a substitute for a jurisdiction-specific privacy notice.

## 1. Current live MVP

The public GitHub Pages website is connected to a FastAPI backend hosted on Render. When a learner submits a question, the browser sends it over HTTPS to the backend; the backend sends it to the AI provider selected in its private hosting configuration and returns the generated answer. The project does not currently implement learner accounts or a project database.

The backend's application access log records request method, path and response status only; it is designed not to record learner question bodies, query strings, headers or credentials. This does not mean that the hosting platform, network infrastructure or AI provider processes no technical metadata. Their own processing and retention terms apply and must be reviewed before wider use.

The website warns learners not to submit personal, private, financial, health, educational-record or other sensitive information. This warning is especially important where children may use the service.

## 2. Privacy commitments

Before collecting any information, the project must:

1. Identify a specific and legitimate purpose.
2. Determine the applicable legal basis and jurisdictional requirements.
3. Collect only the minimum necessary information.
4. Explain what is collected, why, who receives it and how long it is retained.
5. Define access controls, security safeguards and deletion procedures.
6. Assess third-party processors and cross-border transfers.
7. Provide an appropriate way to exercise applicable data rights.

## 3. Children and educational settings

If children may use the service or participate in research, conduct a dedicated child-rights, safeguarding and privacy assessment. Define age-appropriate notices, parental/guardian involvement where required, assent/consent processes, moderation, escalation and human supervision before recruitment or deployment.

Do not use the service for high-stakes educational decisions or unsupervised counselling.

## 4. AI provider considerations

The live assistant sends learner questions to the provider configured on the backend. Review that provider's current data retention, model-training practices, processing locations, security, subprocessors, contractual terms and deletion capabilities. Do not send personal or sensitive learner information. Do not describe provider-side processing as zero-retention unless the provider's current terms and configuration explicitly establish that.

## 5. Research data

Research participation must be voluntary and based on approved information and consent procedures. Separate contact details from research responses where feasible. Use pseudonymisation or anonymisation when appropriate, restrict access, define retention periods and avoid publishing identifiable participant data.

## 6. Incident response

A suspected privacy or safeguarding incident should be reported through a private channel, assessed promptly, contained and documented. Follow applicable notification duties and the project's incident response process once established.

## 7. Review

This document must be reviewed whenever the AI provider, data flow, upload handling, analytics, accounts, database, retention practices or research recruitment changes, and before wider deployment.


## Learner file uploads and camera scans

The assistant accepts one PDF, JPEG, PNG, or WEBP file at a time, up to 3 MiB, through its Gemini-enabled file-analysis endpoint. The API validates the declared media type and basic file signature. FastAPI/Starlette receives the multipart upload through a spooled temporary file, which may use temporary disk storage after its memory threshold is exceeded; the handler then reads at most 3 MiB into memory for analysis. The application does not save the upload to persistent application storage. The browser's Scan control uses the device file picker with an environment-camera capture hint where supported; camera availability and picker behaviour depend on the browser and device. The uploaded content is sent to the configured AI provider for analysis, so provider processing and retention terms apply. Do not upload documents containing passwords, identity numbers, private records, or other sensitive personal information.
