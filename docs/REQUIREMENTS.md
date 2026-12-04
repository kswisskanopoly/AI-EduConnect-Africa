# Project Requirements

**Status:** Baseline requirements for an early-stage prototype; requirements must be validated with stakeholders.

## 1. Purpose

This document records functional, quality, security, privacy and research requirements for AI EduConnect Africa. It distinguishes implemented behaviour from proposed requirements.

## 2. Current functional requirements

| ID | Requirement | Current status |
|---|---|---|
| FR-C01 | Display project purpose and mission | Implemented in `index.html` |
| FR-C02 | Provide responsive navigation and page sections | Implemented in `index.html` |
| FR-C03 | Accept a learner question in the demo interface | Implemented in `index.html` |
| FR-C04 | Display prepared responses for selected topics | Implemented in `index.html` |
| FR-C05 | Provide introductory learning pathway descriptions | Implemented in `index.html` |
| FR-C06 | Disclose that the assistant is a demo and not live AI | Implemented in `index.html` |

## 3. Proposed functional requirements

| ID | Requirement | Acceptance evidence |
|---|---|---|
| FR-P01 | Provide curated, reviewed learning resources | Each resource has a source, owner/reviewer, review date and licence/usage note |
| FR-P02 | Support defined learner and educator journeys | Documented user tasks and usability-test results |
| FR-P03 | If live AI is approved, send requests only through a protected server-side service | Architecture review, secret scan and integration tests |
| FR-P04 | Disclose AI-generated content and known limitations | User-facing disclosure and test evidence |
| FR-P05 | Provide a route to report harmful, incorrect or unsafe content | Published reporting channel and response procedure |
| FR-P06 | Support language and accessibility needs identified through research | Language review and accessibility testing |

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
- If an AI endpoint is introduced, apply rate limits, abuse controls, output handling and safe error responses.
- Test security controls before release and document residual risks.

## 6. Privacy and safeguarding requirements

- Do not collect personal data in the current demo.
- Define lawful purpose, data minimisation, retention, access and deletion before any collection.
- Complete a privacy and safeguarding risk assessment before research or child-facing deployment.
- Obtain appropriate ethics review and informed consent/assent where human-participant research is planned.
- Do not use learner data to train or tune models without a separately assessed legal, ethical and consent basis.

## 7. Verification

Every requirement should have a test, review or documented rationale. A requirement is not complete merely because it appears in this document. Maintain evidence such as test results, review records, screenshots, issue references and release notes.
