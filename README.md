# AI EduConnect Africa

**Empowering African Learners Through AI**

[![Development status](https://img.shields.io/badge/status-Phase%202%20prototype-blue)](https://github.com/kswisskanopoly/AI-EduConnect-Africa)
[![Security policy](https://img.shields.io/badge/security-policy%20published-informational)](SECURITY.md)
[![Hosted on GitHub Pages](https://img.shields.io/badge/hosting-GitHub%20Pages-brightgreen)](https://kswisskanopoly.github.io/AI-EduConnect-Africa/)

AI EduConnect Africa is an early-stage education technology project exploring how accessible digital learning support and responsible artificial intelligence can help learners across Africa build knowledge, digital confidence and career readiness.

> **Current implementation status:** The public website is a static HTML, CSS and JavaScript prototype. Its Learning Assistant uses prepared, rule-based responses in the browser. It is not connected to a live AI model, user accounts, a database or a server-side application. Planned capabilities are identified as planned throughout this repository.

## Contents

- [Project purpose](#project-purpose)
- [Problem and intended contribution](#problem-and-intended-contribution)
- [Target users](#target-users)
- [Current prototype](#current-prototype)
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

## Current prototype

The existing `index.html` provides:

- A responsive project landing page.
- Project overview and mission sections.
- An interactive Learning Assistant demonstration.
- Prepared guidance for study planning, digital skills, online safety, career exploration and introductory mathematics questions.
- Three starter learning pathways.
- A visible notice explaining that the assistant is a demo and advising visitors not to submit private or sensitive information.

### What the prototype does not do

- It does not call a live AI model or external AI API.
- It does not authenticate users or maintain learner accounts.
- It does not save chat conversations to a project database.
- It does not provide verified curriculum-aligned answers or a curated resource catalogue.
- It has not been established as suitable for unsupervised use by children.
- It has not undergone a formal independent security, accessibility or educational-effectiveness audit.

## Technical overview

| Layer | Current implementation | Future consideration |
|---|---|---|
| User interface | HTML5 | Component-based interface if justified |
| Styling | CSS3 | Design tokens and tested responsive patterns |
| Interaction | Browser JavaScript | Modular, tested application logic |
| Assistant | Prepared rule-based responses | Evaluated AI service behind a secure server-side API |
| Hosting | GitHub Pages | Additional Cloudflare Pages deployment after verification |
| Data | No project backend or database | Data minimisation, consent and governance before collection |

The current architecture is intentionally static. See [System Architecture](docs/ARCHITECTURE.md).

## Responsible AI, privacy and security

The project adopts the following design commitments:

- Human oversight and clear disclosure of AI limitations.
- Privacy by design and data minimisation.
- Inclusive and accessible learning experiences.
- Age-appropriate safeguards and special care where children may be involved.
- Transparency about the source and status of learning content.
- Security testing before connecting external services.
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

### Future product development
- [ ] Curate and verify educational resources.
- [ ] Evaluate a secure server-side AI integration.
- [ ] Implement suitable abuse prevention, monitoring and human escalation.
- [ ] Conduct usability, accessibility, safety and educational evaluation.
- [ ] Assess deployment options, including Cloudflare Pages, without disrupting GitHub Pages.

### Research dissemination
- [ ] Complete a documented literature review.
- [ ] Obtain required research ethics approvals before human-participant research.
- [ ] Analyse valid evidence and report limitations.
- [ ] Prepare a manuscript for a suitable peer-reviewed venue.
- [ ] Publish reproducible supporting materials where ethical and lawful.

## Repository guide

| Path | Description |
|---|---|
| `index.html` | Existing static website and Learning Assistant demo |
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
2. Open `index.html` in a modern web browser, or serve the folder with a local static web server.
3. Test the sample Learning Assistant questions and responsive layout.

Do not enter personal, private, financial, educational-record, health or other sensitive information into the demo.

## Contributing

Contributions, issue reports and constructive feedback are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) before submitting changes. Security vulnerabilities must be reported privately using the process in [SECURITY.md](SECURITY.md), not in a public issue.

## Citation and attribution

If you use or discuss this software, please cite the repository using the metadata in [CITATION.cff](CITATION.cff). A suggested citation format is:

> Abdullahi, Y. (n.d.). *AI EduConnect Africa* [Computer software]. GitHub. https://github.com/kswisskanopoly/AI-EduConnect-Africa

For academic publications, cite the specific software version or release used where possible. Do not treat this README as a peer-reviewed research publication.

## Project links

- **Repository:** https://github.com/kswisskanopoly/AI-EduConnect-Africa
- **Current GitHub Pages site:** https://kswisskanopoly.github.io/AI-EduConnect-Africa/
- **Security policy:** [SECURITY.md](SECURITY.md)

## Limitations

AI EduConnect Africa is a developing prototype. Its educational impact, model performance, security posture, legal compliance and suitability for particular learner groups have not yet been independently established. The project will make claims only when supported by documented implementation and evaluation evidence.

---

**AI EduConnect Africa — Learn. Grow. Connect.**
