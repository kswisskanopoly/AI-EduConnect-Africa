# AI EduConnect Africa

**Empowering African Learners Through AI**

[![Development status](https://img.shields.io/badge/status-Live%20AI%20integration%20%7C%20Phase%203%20QA-blue)](https://github.com/kswisskanopoly/AI-EduConnect-Africa)
[![Security policy](https://img.shields.io/badge/security-policy%20published-informational)](SECURITY.md)
[![Hosted on GitHub Pages](https://img.shields.io/badge/hosting-GitHub%20Pages-brightgreen)](https://kswisskanopoly.github.io/AI-EduConnect-Africa/)

AI EduConnect Africa is an education technology project developing accessible digital learning support and responsible AI assistance for learners across Africa.

> **Current implementation status:** The public GitHub Pages website is built with HTML, CSS and JavaScript. Its Learning Assistant sends learner questions to the project API hosted on Render. The FastAPI backend supports server-configured AI providers, including Gemini, and returns generated answers to the website. The project has reached the live-AI integration milestone. The team completed its MVP subject-testing phase across 22 Learning Hub subjects during 26–28 December 2026. Igbo and Yoruba language improvements were subsequently deployed. The completed testing record documents subject coverage and observed behaviour; it does not establish measured learning gains, universal pass rates, independent certification of every answer or full WAEC/NECO curriculum alignment. A successful integration test does not establish curriculum alignment, educational effectiveness, production readiness or suitability for unsupervised use by children. The project does not currently provide learner accounts or a project database.

## Contents

- [Project purpose](#project-purpose)
- [Problem and intended contribution](#problem-and-intended-contribution)
- [Target users](#target-users)
- [Live AI integration](#live-ai-integration)
- [Technical overview](#technical-overview)
- [Responsible AI, privacy and security](#responsible-ai-privacy-and-security)
- [Research and evaluation approach](#research-and-evaluation-approach)
- [Roadmap](#roadmap)
- [Repository guide](#repository-guide)
- [Run locally](#run-locally)
- [Contributing](#contributing)
- [Citation and attribution](#citation-and-attribution)
- [Project links](#project-links)
- [Limitations](#limitations)

## Project purpose

The project investigates a human-centred approach to educational technology, with a focus on:

1. Making introductory study guidance easier to access.
2. Supporting foundational digital literacy and online safety awareness.
3. Helping learners explore learning and career pathways.
4. Promoting responsible, inclusive and age-appropriate use of AI in education.
5. Developing and evaluating the project transparently before any wider deployment.

The project motto is **Empowering African Learners Through AI**.

## Problem and intended contribution

Learners may encounter barriers to timely learning support, relevant digital skills opportunities, accessible resources and career guidance. AI EduConnect Africa is being developed as a prototype to explore whether a simple, mobile-friendly learning interface and carefully governed AI-supported services could help address some of these needs.

The intended contribution is a documented, testable and context-aware prototype—not a claim that these challenges have already been solved. The project's educational value, usability, safety and effectiveness must be evaluated with appropriate evidence.

## Target users

The intended stakeholder groups are:

- Students and other learners.
- Teachers and educators.
- Parents and guardians.
- Young people developing foundational digital skills.
- Learners exploring further education and career options.

Specific age groups, accessibility needs, languages and deployment contexts must be defined through stakeholder research before production use.

## Live AI integration

The public website and backend are connected through the assistant endpoint:

1. The browser interface in `index.html` loads `js/assistant.js`.
2. The client sends the learner question as JSON to the Render API endpoint `POST /api/v1/assistant/respond`.
3. The FastAPI backend validates the question and dispatches it to the explicitly configured server-side provider.
4. The provider adapter supports Gemini and OpenAI; the active provider and credentials are configured in the hosting environment, not in browser code.
5. The API returns the generated answer to the browser interface.

The repository includes learner-oriented system instructions, input validation, bounded request sizes, privacy-conscious application logging, defensive response headers and safe provider error handling. The website displays a LIVE AI label and warns users not to submit sensitive information.

### Current limitations

- No learner accounts, authentication or project database are implemented.
- The repository does not establish that answers are verified against a national curriculum or curated educational resource set.
- AI-generated responses can be inaccurate and require verification.
- Broad subject coverage, learner-level suitability, accessibility, safety and mobile usability still require structured testing.
- The integration has not been established as suitable for unsupervised use by children.
- A successful integration or mathematics test is not a substitute for independent security, accessibility or educational-effectiveness evaluation.

## Technical overview

| Layer | Current implementation | Future consideration |
|---|---|---|
| User interface | HTML5 | Component-based interface if justified |
| Styling | CSS3 | Design tokens and tested responsive patterns |
| Interaction | Browser JavaScript | Modular, tested application logic |
| Assistant | Browser interface connected to the FastAPI assistant API; server-side provider adapters include Gemini and OpenAI | Structured evaluation, safeguards and monitored release |
| Hosting | GitHub Pages website and Render-hosted FastAPI backend | Additional hosting changes only after verification |
| Data | No learner accounts or project database; questions are sent to the configured AI provider through the backend | Data minimisation, consent and governance before any collection or storage |

The current system uses a static website with a separate API backend. See [System Architecture](docs/ARCHITECTURE.md) and [Backend Guide](backend/README.md).

## Responsible AI, privacy and security

The project adopts the following design commitments:

- Human oversight and clear disclosure of AI limitations.
- Privacy by design and data minimisation.
- Inclusive and accessible learning experiences.
- Age-appropriate safeguards and special care where children may be involved.
- Transparency about the source and status of learning content.
- Continue security testing whenever external services, data flows or deployment settings change.
- No API secrets in browser code or public repository files.
- Evaluation for accuracy, bias, safety and educational suitability before release.

Read [SECURITY.md](SECURITY.md) and [Privacy Principles](docs/PRIVACY.md). These documents describe project requirements and current limitations; they do not certify compliance with any law or standard.

The project uses the following guidance as reference points, subject to contextual review:

- [UNESCO Recommendation on the Ethics of Artificial Intelligence](https://www.unesco.org/ethics-ai/en/recommendation)
- [UNESCO Guidance for Generative AI in Education and Research](https://www.unesco.org/en/articles/guidance-generative-ai-education-and-research)
- [NIST AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework)
- [W3C Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/)

Referencing a framework does not mean the project is certified or fully compliant with it.

## Research and evaluation approach

The research plan is to understand stakeholder needs and assess the prototype through a transparent, evidence-based process. Proposed methods may include literature review, questionnaires, interviews, usability testing and structured evaluation with learners and educators.

No participant-level dataset, validated sample size, ethics approval, measured learning outcome or completed evaluation result is asserted in this repository at this stage. Any research involving people—especially minors—must have an appropriate ethics review, informed consent/assent process, safeguarding arrangements and data-protection plan before recruitment or data collection.

See [Research Protocol](docs/RESEARCH_PROTOCOL.md) and [Publication Plan](docs/PUBLICATION_PLAN.md).

## Roadmap

### Foundation and prototype
- [x] Establish the public repository and project identity.
- [x] Publish the initial static website.
- [x] Add a browser-based Learning Assistant demonstration.
- [x] Add an initial security policy.
- [ ] Complete and document baseline functional, accessibility and security checks.

### Documentation and governance
- [x] Establish the international documentation and research-planning foundation.
- [ ] Confirm project requirements with stakeholders.
- [ ] Finalise privacy, safeguarding and research ethics procedures.
- [x] Select and document the Apache License 2.0 in the root `LICENSE` file.
- [ ] Establish repeatable testing and release procedures.

## License

This project is licensed under the [Apache License, Version 2.0](LICENSE). You may obtain a copy of the License at https://www.apache.org/licenses/LICENSE-2.0.

### Phase 3 — MVP testing and ongoing quality assurance
- [x] Complete initial manual MVP functional testing and prepare consolidated team testing reports.
- [x] Complete the MVP subject-testing phase across all 22 Learning Hub subjects (26–28 December 2026); see [ATF MVP Validation Summary](docs/ATF_MVP_VALIDATION_SUMMARY.md).
- [ ] Evaluate explanations for secondary, polytechnic and university learning levels.
- [ ] Test accuracy, clarity, age-appropriateness, safety and refusal behaviour.
- [ ] Test mobile usability, accessibility and performance on low-bandwidth connections.
- [x] Consolidate the completed MVP testing record and document evidence boundaries; continue targeted improvements based on findings.
- [ ] Establish appropriate consent, safeguarding and ethics procedures before any testing involving minors.

### Future product development
- [ ] Curate and verify educational resources.
- [ ] Review monitoring, abuse prevention and human escalation controls for deployment.
- [ ] Conduct independent security, accessibility, safety and educational evaluation.
- [ ] Assess deployment changes without disrupting the existing GitHub Pages site.

### Research dissemination
- [ ] Complete a documented literature review.
- [ ] Obtain required research ethics approvals before human-participant research.
- [ ] Analyse valid evidence and report limitations.
- [ ] Prepare a manuscript for a suitable peer-reviewed venue.
- [ ] Publish reproducible supporting materials where ethical and lawful.

## Repository guide

| Path | Description |
|---|---|
| `index.html` | Public website and live-AI Learning Assistant interface |
| `README.md` | Project overview and entry point |
| `SECURITY.md` | Vulnerability reporting and security guidance |
| `docs/PROJECT_CHARTER.md` | Scope, goals, stakeholders and governance |
| `docs/REQUIREMENTS.md` | Functional and non-functional requirements |
| `docs/ARCHITECTURE.md` | Current architecture and planned evolution |
| `docs/PRIVACY.md` | Privacy and data-governance principles |
| `docs/RESEARCH_PROTOCOL.md` | Proposed research design and ethics safeguards |
| `docs/PUBLICATION_PLAN.md` | Research manuscript and dissemination plan |
| `CONTRIBUTING.md` | Contribution and review process |
| `CHANGELOG.md` | Human-readable change history |
| `CITATION.cff` | Citation metadata for the software project |

## Run locally

The current prototype has no build step or package installation requirement.

1. Clone the repository:
   ```bash
   git clone https://github.com/kswisskanopoly/AI-EduConnect-Africa.git
   cd AI-EduConnect-Africa
   ```
2. Serve the folder with a local static web server and open the local URL. The live API only allows explicitly configured browser origins, so local chat requests will not work unless the backend CORS allowlist is deliberately updated for that local origin. Do not expose or change provider secrets to run the static frontend.
3. Test the sample Learning Assistant questions and responsive layout.

Do not enter personal, private, financial, educational-record, health or other sensitive information into the live assistant. Questions and supported uploads are sent to the configured AI provider through the backend; review the provider's current data-processing terms before use.

## Contributing

Contributions, issue reports and constructive feedback are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting changes. Security vulnerabilities must be reported privately using the process in [SECURITY.md](SECURITY.md), not in a public issue.

## Citation and attribution

If you use or discuss this software, please cite the repository using the metadata in [CITATION.cff](CITATION.cff). A suggested citation format is:

> Abdullahi, Y. (n.d.). *AI EduConnect Africa* [Computer software]. GitHub. https://github.com/kswisskanopoly/AI-EduConnect-Africa

For academic publications, cite the specific software version or release used where possible. Do not treat this README as a peer-reviewed research publication.

## Project links

- **Repository:** https://github.com/kswisskanopoly/AI-EduConnect-Africa
- **Current GitHub Pages site:** https://kswisskanopoly.github.io/AI-EduConnect-Africa/
- **Render API:** https://ai-educonnect-africa.onrender.com
- **Backend guide:** [backend/README.md](backend/README.md)
- **Security policy:** [SECURITY.md](SECURITY.md)

## Limitations

AI EduConnect Africa is a developing live-AI integration that is entering structured learner testing and quality assurance. Its educational impact, curriculum alignment, model performance across subjects and learner levels, security posture, legal compliance and suitability for particular learner groups have not yet been independently established. The project will make claims only when supported by documented implementation and evaluation evidence.

---

**AI EduConnect Africa — Learn. Grow. Connect.**
