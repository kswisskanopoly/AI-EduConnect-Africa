# System Architecture

**Current state:** Static single-page prototype  
**Status:** Descriptive architecture and proposed future direction

## 1. Current architecture

The current public prototype is implemented in a single `index.html` file containing HTML, CSS and browser-side JavaScript.

```text
Visitor
  |
  v
Static HTML page (index.html)
  |-- HTML: page structure and content
  |-- CSS: responsive presentation
  |-- JavaScript: chat interface and event handling
  |      |
  |      v
  |   Local demoAnswer() rules
  |      |
  |      v
  |   Prepared response displayed in browser
  |
  v
GitHub Pages hosting
```

There is currently no project API, live model, authentication service, application database or server-side conversation processing.

## 2. Current data flow

1. A visitor types a question into the browser form.
2. JavaScript trims the input and displays the question.
3. The local `demoAnswer()` function matches selected keywords.
4. A prepared response is rendered into the page using DOM text content.
5. The browser does not send the question to a project AI backend.

The prototype includes a 500-character input limit and a visible warning not to submit sensitive information. These controls do not constitute a full security or privacy assessment.

## 3. Proposed future architecture (not implemented)

Any live AI feature should be considered only after requirements, educational value, privacy, safeguarding, legal and security assessments.

```text
Learner / Educator
       |
       v
Accessible web interface
       |
       | HTTPS request
       v
Project backend / API gateway
       |-- Authentication or session controls, if needed
       |-- Input validation and abuse prevention
       |-- Privacy-preserving logging policy
       |-- Safety and policy checks
       |
       v
Approved AI provider (optional)
       |
       v
Output validation and safety handling
       |
       v
User-facing response with AI disclosure
```

This is a conceptual design only. Provider, hosting, model, storage, authentication and monitoring choices have not been selected.

## 4. Security boundaries

- Browser code is public and must be treated as untrusted.
- Secrets must remain in a protected server-side environment.
- The backend must not trust client-supplied identity, role or validation claims.
- Any data store must have a documented purpose, access model, retention period and deletion process.
- Third-party AI providers require due diligence covering data handling, retention, training use, location, security and contractual terms.

## 5. Architecture decision records

Material choices should be recorded in short Architecture Decision Records (ADRs), including context, options, decision, consequences and date. Record a decision before introducing a live AI provider, database, authentication, analytics or a new hosting platform.

## 6. Quality attributes to validate

- Accessibility and usability.
- Privacy and data minimisation.
- Security and resilience.
- Accuracy and educational suitability.
- Explainability and transparency.
- Maintainability and portability.
- Performance under realistic network conditions.

## 7. Deployment

GitHub Pages is the current published hosting target. Cloudflare Pages is a proposed additional deployment. Any deployment change must preserve the existing repository, `main` branch and working GitHub Pages site unless a separately reviewed migration plan is approved.
