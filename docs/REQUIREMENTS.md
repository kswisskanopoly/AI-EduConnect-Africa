# Project Requirements

**Status:** Baseline requirements for the live-AI MVP; proposed requirements remain subject to stakeholder validation.

## 1. Purpose

This document records functional, quality, security, privacy and research requirements for AI EduConnect Africa. It distinguishes implemented behaviour from proposed requirements and does not claim independent certification.

## 2. Current functional requirements

| ID | Requirement | Current status / evidence |
|---|---|---|
| FR-C01 | Display project purpose and mission | Implemented in `index.html` |
| FR-C02 | Provide responsive navigation and page sections | Implemented in `index.html` and `learning-hub.html` |
| FR-C03 | Accept learner questions in the Learning Assistant | Implemented in `index.html` and `js/assistant.js`; browser input is limited to 500 characters |
| FR-C04 | Send questions through a server-side API and display generated answers | Implemented through the Render FastAPI endpoint; backend validates questions and routes to the configured provider |
| FR-C05 | Provide subject and learning pathways | Implemented in the Learning Hub with 22 priority subjects and language pathways |
| FR-C06 | Disclose AI-generated content and its limitations | User-facing privacy/safety notice; learners are told to verify important information |
| FR-C07 | Support bounded learning-material uploads | Implemented for PDF, JPEG, PNG and WEBP files up to 3 MiB; processed in memory by the backend and available through the Gemini-enabled file-analysis route |
| FR-C08 | Provide browser-based speech playback for assistant answers | Implemented using the browser SpeechSynthesis API where supported |
| FR-C09 | Provide topic-matched visual learning aids | Implemented for selected supported topics using accessible SVG diagrams and explanatory steps |
| FR-C10 | Protect the API boundary | Implemented request validation, explicit CORS allowlist, request-size limits, safe errors, privacy-conscious access logs and optional Redis-backed rate limiting |

## 3. Proposed functional requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| FR-P01 | Provide curated, reviewed learning resources | Each resource has a source, reviewer/owner, review date and licence/usage note |
| FR-P02 | Support defined learner and educator journeys | Documented user tasks and usability-test results |
| FR-P03 | Provide a route to report harmful, incorrect or unsafe content | Published reporting channel and response procedure |
| FR-P04 | Expand and validate language and accessibility support | Language review, accessibility testing and stakeholder feedback |
| FR-P05 | Map learning content to relevant national and institutional curricula | Versioned curriculum map with sources, review dates and subject-matter review |

## 4. Non-functional requirements

- **Accessibility:** Use WCAG 2.2 as a target reference; test keyboard access, focus visibility, labels, contrast, semantics and assistive-technology behaviour. Do not claim conformance without evaluation.
- **Usability:** Design for mobile-first use and test with representative users.
- **Performance:** Establish measurable performance budgets before production release.
- **Reliability:** Provide clear error states and avoid presenting unavailable services as operational.
- **Maintainability:** Keep code and documentation understandable; review changes through version control.
- **Compatibility:** Test agreed modern browsers and device sizes.
- **Local relevance:** Validate examples, language, connectivity assumptions and educational content with stakeholders.

## 5. Security requirements

- Never expose API keys, credentials or private tokens in client-side code or repository history.
- Validate and constrain all untrusted inputs at server boundaries.
- Apply least privilege, dependency review and secure configuration.
- Use HTTPS and appropriately configured security headers.
- Apply proportionate rate limits, abuse controls, safe output handling and generic error responses.
- Test security controls before release and document residual risks.

## 6. Privacy and safeguarding requirements

- Do not request or collect unnecessary personal data in the current assistant.
- Explain that learner questions and supported uploads are sent to the configured AI provider through the backend.
- Define lawful purpose, data minimisation, retention, access and deletion before any new collection.
- Complete a privacy and safeguarding risk assessment before research or child-facing deployment.
- Obtain appropriate ethics review and informed consent/assent where human-participant research is planned.
- Do not use learner data to train or tune models without a separately assessed legal, ethical and consent basis.

## 7. Verification

Every requirement should have a test, review or documented rationale. The initial manual MVP functional testing has been completed and consolidated into team reports. Broader curriculum alignment, accessibility, educational effectiveness and independent security evaluation remain ongoing work. Maintain evidence such as test results, review records, screenshots, issue references and release notes.
