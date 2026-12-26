# Privacy and Data Governance Principles

**Status:** Project principles and future requirements; not a legal compliance certification or a substitute for a jurisdiction-specific privacy notice.

## 1. Current prototype

The current website is a static browser-side demonstration. The project code reviewed for this documentation does not implement a project account system, database or live AI API. The assistant displays prepared responses locally in the browser.

Visitors are instructed not to enter personal, private, financial, health, educational-record or other sensitive information. Hosting providers may independently process technical request data under their own terms and policies.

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

Do not use the prototype for high-stakes educational decisions or unsupervised counselling.

## 4. AI provider considerations

Before connecting an AI provider, review its data retention, model-training practices, processing locations, security, subprocessors, contractual terms and deletion capabilities. Do not send personal or sensitive learner information unless the use has been separately approved and appropriately protected.

## 5. Research data

Research participation must be voluntary and based on approved information and consent procedures. Separate contact details from research responses where feasible. Use pseudonymisation or anonymisation when appropriate, restrict access, define retention periods and avoid publishing identifiable participant data.

## 6. Incident response

A suspected privacy or safeguarding incident should be reported through a private channel, assessed promptly, contained and documented. Follow applicable notification duties and the project's incident response process once established.

## 7. Review

This document must be reviewed before any new data collection, analytics, accounts, database, AI API or research recruitment is introduced.


## Learner file uploads and camera scans

The assistant accepts one PDF, JPEG, PNG, or WEBP file at a time, up to 3 MiB, through its Gemini-powered file-analysis endpoint. The API validates the declared media type and basic file signature, processes the bytes in memory, and does not write the upload to persistent storage. The browser's Scan control uses the device file picker with an environment-camera capture hint where supported; camera availability and picker behavior depend on the browser and device. Do not upload documents containing passwords, identity numbers, private records, or other sensitive personal information. Provider processing is subject to the configured AI provider's terms and retention practices; do not describe provider-side processing as zero-retention.
