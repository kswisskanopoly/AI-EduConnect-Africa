# AI EduConnect Africa — Release, Runtime Security and Curriculum Audit

**Audit date:** 28 December 2026  
**Repository:** https://github.com/kswisskanopoly/AI-EduConnect-Africa  
**Public website:** https://kswisskanopoly.github.io/AI-EduConnect-Africa/  
**Backend:** https://ai-educonnect-africa.onrender.com

## 1. Executive status

This is a source-level and public-documentation audit, not a penetration test, legal opinion, independent curriculum certification, or proof of production availability.

| Area | Verified position | Remaining work |
|---|---|---|
| Learning Hub | 22 subject cards are present in the published Pages build. | The catalogue is a priority selection, not the complete Nigerian curriculum or WAEC/NECO subject list. |
| Languages | Hausa, French, Arabic, Igbo and Yoruba pathways are represented. | Native-speaker review of spelling, naturalness, dialect coverage and pronunciation is still required. |
| Visual learning | The assistant contains topic-triggered visual guides and diagram templates. | Subject experts must validate every scientific, mathematical, accounting and technical drawing. |
| Frontend security | Responses are rendered through safe DOM construction; no `innerHTML` use was found in the assistant renderer. CSP and referrer policy are present. | Complete device, browser, accessibility and deployed-header checks. |
| Backend security | Request validation, explicit CORS origins, upload limits/signature checks, security headers and privacy-conscious application logging are present in source. | Verify deployed Render configuration and headers; enable an appropriate shared rate limiter before scale. |
| Gemini response handling | Source now allows 4,096 output tokens, a 45-second provider timeout and explicit truncation notices. | Confirm the deployed Render revision and perform a controlled live request. |
| Privacy | A public privacy notice is included in the Pages build. | Complete legal review, provide a durable project contact address and implement the consent safeguard before release. |
| Android/iOS | The responsive website is available. | No PWA manifest/service worker or native Android/iOS project was found in the repository at audit time. Build and test store packages. |
| App-store release | Store requirements have been researched. | Developer accounts, signing, app review, child-safety decisions and store metadata are not yet complete. |

## 2. Render deployment verification — outstanding

The repository's backend code and automated tests are updated, but a GitHub merge or successful CI run does not prove that Render has deployed that revision.

The Render service must be checked in its own dashboard or an authorised Render integration. Verify:

1. The deployed commit matches the current `main` commit containing the Gemini response-completeness change.
2. The service reports healthy and remains available after a cold start.
3. `GET /health` returns the expected service health response.
4. `GET /api/v1/assistant/status` reports configuration accurately and does not claim that it performed a provider network check.
5. A controlled text request returns HTTP 200 and a complete answer; inspect provider finish reason and truncation disclosure.
6. A permitted test image/PDF request returns a safe response and does not persist the upload.
7. Response headers, CORS origin, request-size limit, timeout, rate limiting, logs and environment configuration match the intended deployment.

**Important:** the status endpoint is a configuration/status response, not a live Gemini connectivity probe. The website now begins in a neutral READY state and displays LIVE AI only after a successful live response. Do not infer provider availability from the badge before the first successful request.

The Render free web-service tier can sleep after inactivity and can take time to wake. Render states that free instances are not intended for production use. Do not promise uninterrupted availability or school-wide service-level guarantees on the free tier. Review current plan terms before launch: https://render.com/pricing and https://render.com/docs/free.

No provider secrets, model settings, Render environment variables or paid services were changed as part of this audit.

## 3. Runtime security and privacy findings

### Controls observed in source

- CORS uses an explicit origin allowlist; CORS is not authentication.
- API request and upload sizes are bounded.
- Supported upload MIME types and basic file signatures are checked.
- Multipart uploads may use framework-managed spooled temporary storage while the request is processed. The application does not intentionally save learner uploads to persistent project storage.
- Application logs are designed to record request method, API path and response status rather than learner prompt bodies or credentials.
- Gemini credentials are read from server-side configuration, not embedded in public JavaScript.
- Assistant output is built with DOM elements and text nodes rather than interpreted as arbitrary HTML.
- CSP, referrer policy and backend security response headers are configured in source.
- The public privacy notice explains the current question, file and third-party AI processing flows.

### Outstanding controls

1. **Rate limiting:** the optional Redis-backed shared limiter is not enabled in the current deployment configuration. Do not enable it without a suitable private Redis service, correct proxy/client-IP handling and tested secrets. An in-process limiter is not a safe substitute for a shared limiter on a horizontally scaled service.
2. **Child privacy:** the service is intended for learners, including secondary-school students. Before wider use with minors, complete a Nigeria Data Protection Act review, determine lawful bases, age/consent flows, school/parent responsibilities, retention and cross-border processing. The UI's AI-processing acknowledgement is not age verification or parental consent.
3. **Third-party AI disclosure:** the user must clearly understand before submitting that questions/files are sent to the configured AI provider. The consent safeguard is being added in a separate pull request and must pass CI and be published before store submission.
4. **Public contact:** provide a monitored project support/privacy email or other durable contact channel. A repository link alone is not an ideal long-term support channel for app-store review.
5. **Operational safeguards:** review abuse monitoring, incident response, provider retention terms, dependency updates, backups (if storage is later introduced), and documented deletion procedures.
6. **Hosting headers:** GitHub Pages does not allow arbitrary custom HTTP response headers at repository level. A CSP meta policy does not replace headers such as X-Frame-Options or X-Content-Type-Options. Do not add fake meta tags to claim those headers exist.
7. **No user accounts:** do not introduce accounts, learner profiles, analytics, persistent chat history or school records without a separate data-protection design and user-facing notice.

### Relevant Nigerian law

Section 31 of the Nigeria Data Protection Act 2023 addresses children and persons lacking legal capacity, including parental/guardian consent and age/consent verification where consent is relied upon, with defined exceptions. The education exception is conditional; it should not be treated as a blanket exemption for an independent public chatbot. Obtain qualified Nigerian data-protection advice before processing identifiable children's data at scale.

Official Act: https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf

## 4. Curriculum quality audit

### Current catalogue

The published Learning Hub contains 22 subject cards:

1. General Mathematics
2. Biology
3. Chemistry
4. Physics
5. Agricultural Science
6. Further Mathematics
7. Geography
8. Technical Drawing
9. Economics
10. Government
11. Financial Accounting
12. Commerce
13. Civic Education
14. English Language
15. Literature-in-English
16. Christian Religious Knowledge (CRK)
17. Islamic Religious Studies (IRS/IRK)
18. Hausa Language
19. French Language
20. Arabic Language
21. Igbo Language
22. Yoruba Language

This is a useful priority catalogue, not a complete list of Nigerian secondary-school subjects or all examination choices. The assistant remains open to questions outside these cards.

### Revised NERDC Senior Secondary curriculum

The NERDC SSS1 subject offering identifies the following core and compulsory subjects: English Language, General Mathematics, Citizenship and Heritage Studies, Digital Technologies and Trades.

The NERDC subject portals also list science, humanities and business offerings. Examples include Nigerian History, Government, CRK, Islamic Studies, Nigerian languages, French, Arabic, Visual Arts, Music, Literature-in-English, Home Management, Catering Craft, Further Mathematics, Biology, Chemistry, Physics, Agricultural Science, Physical Education, Health Education, Food and Nutrition, Geography, Technical Drawing, Financial Accounting, Commerce, Marketing and Economics.

Official sources:
- NERDC revised SSS curriculum: https://nerdc.gov.ng/content_manager/new_senior_curriculum_home.html
- SSS1 core and compulsory subjects: https://lmis.nerdcportals.com.ng/s1_core
- SSS1 science subjects: https://lmis.nerdcportals.com.ng/s1_science
- SSS1 humanities subjects: https://lmis.nerdcportals.com.ng/s1_humanities
- SSS1 business subjects: https://lmis.nerdcportals.com.ng/s1_business

### WAEC transition caution

WAEC Nigeria's current WASSCE entry FAQ says candidates in 2026 and 2027 can sit English Language and General Mathematics as the two core subjects, with six or seven other subjects to make eight or nine in total. The same FAQ says Citizenship and Heritage Studies and Digital Technologies will not be examined until 2028 because new curricula and examination syllabuses are still being developed.

Official WAEC entry regulations: https://www.waecnigeria.org/node/102

Other official curriculum and examination communications have described a broader five-core structure, including one trade subject. Because the published material is not fully consistent, the assistant must not give a definitive candidate-specific subject combination based on a generic prompt. It should direct learners and schools to verify the current registration portal and the relevant exam-year instructions.

The Learning Hub should preserve Civic Education as a current transition/examination pathway while planning a distinct Citizenship and Heritage Studies pathway for the revised curriculum. Digital Technologies should not be represented as identical to an older ICT/Computer Studies syllabus without mapping the new curriculum.

### Coverage gaps to address

The 22-card selection does not yet provide dedicated cards for several revised-curriculum offerings, including Citizenship and Heritage Studies, Digital Technologies, Trades, Nigerian History, Marketing, Visual Arts, Music, Physical Education, Health Education, Food and Nutrition, Home Management and Catering Craft. This is not a defect if the catalogue is clearly labelled as a priority selection, but it is a roadmap gap.

NECO subject availability and syllabuses must be checked independently. Do not assume that a WAEC subject list, subject combination or examination rule automatically applies to NECO.

### Content and diagram quality

The assistant contains detailed teaching guidance for important topics in Chemistry, Civic Education, Government, CRK, IRS, Technical Drawing, Hausa, French, Arabic, Igbo, Yoruba, Economics, Financial Accounting, Literature and Geography. The visual registry contains topic-triggered learning guides for science, computing, languages, accounting, mathematics and other subjects.

These are useful learning supports, but the current automated tests do not establish that every subject and every syllabus topic is factually correct. Before store release:

- Map each subject to the applicable official WAEC/NECO syllabus and revised NERDC curriculum, recording version and effective year.
- Review topic coverage with qualified teachers or subject specialists.
- Verify equations, units, chemical notation, graph axes, diagrams, historical dates, constitutional references and religious citations.
- Have Hausa, Igbo and Yoruba examples reviewed by proficient speakers, preserving standard orthography and noting dialect variation.
- Check age appropriateness, accessibility, screen-reader labels, keyboard navigation, colour contrast and mobile layout.
- Test that diagrams appear only when relevant to the learner's exact topic.
- Record corrections and reviewer sign-off; never label content "WAEC verified" or "NECO verified" until that review has occurred.

## 5. Google Play and Apple App Store readiness

### Current technical position

The repository currently contains a responsive website, but no PWA manifest, service worker, Android Gradle project, Capacitor project or iOS Xcode project was found in the source tree at audit time. Store packaging therefore remains a separate engineering workstream.

### Google Play

- Developer registration currently requires a one-time US$25 fee.
- New personal developer accounts created after 13 November 2023 must run a closed test with at least 12 opted-in testers continuously for 14 days before applying for production access.
- All published apps require a Data safety declaration and a publicly accessible privacy policy URL.
- Target audience, content rating, data sharing, AI processing and Families requirements must be declared accurately.
- New apps and updates must target an Android API level within one year of the latest major Android release.

Official sources:
- Registration: https://support.google.com/googleplay/android-developer/answer/6112435
- Personal account testing: https://support.google.com/googleplay/android-developer/answer/14151465
- Data safety: https://support.google.com/googleplay/android-developer/answer/10787469
- Target API: https://support.google.com/googleplay/android-developer/answer/16561298

### Apple App Store

- Public distribution requires Apple Developer Program membership, currently US$99 per year. A free Apple developer account can be used for learning and some device testing, but not public App Store distribution. Apple states that qualifying nonprofits, accredited educational institutions and government entities may request a fee waiver; this could be explored through a genuine eligible institutional partner. Apple says qualifying nonprofits, accredited educational institutions and government entities may request a fee waiver; this could be explored through a genuine eligible institutional partner, not by misrepresenting the project.
- Apple Guideline 4.2 requires an app to offer features, content and UI beyond a repackaged website. A thin WebView wrapper is not a safe submission strategy.
- Apple requires an accessible in-app privacy policy and privacy-policy URL in App Store Connect, with data uses, third-party sharing, retention and deletion procedures clearly explained.
- Apple's rules require explicit permission before sharing personal data with third-party AI.
- The app needs accurate support contact information and must be complete and tested on real devices.

Official sources:
- Membership: https://developer.apple.com/programs/
- Enrollment requirements: https://developer.apple.com/programs/enroll/
- App Review Guidelines: https://developer.apple.com/app-store/review/guidelines/

### Recommended app route

1. Build and validate an installable PWA with a manifest, icons, offline Learning Hub shell and a service worker that never caches learner prompts, uploaded files or AI responses.
2. Build an Android Trusted Web Activity or a Capacitor-based Android app, test it on real devices, generate a signed Android App Bundle and complete Play Console testing.
3. For iOS, build a genuine native-feeling Capacitor/Swift experience with offline lesson access, native file/camera selection, accessible speech controls and reliable network/cold-start handling. Build/sign the iOS archive using Xcode on macOS or an authorised cloud build service.
4. Do not submit either store package until Render runtime, child-safety, privacy disclosures, support contact, curriculum review and app-store policy checks are complete.

## 6. Funding and free project support tracker

This is an opportunity screen, not a guarantee of eligibility or award. Confirm the live form and current terms before submission. Never pay an intermediary or anyone claiming to guarantee selection.

### Priority opportunities

| Opportunity | Current status and value | Fit / eligibility caution |
|---|---|---|
| GETAccelerated Cohort 5 (Grooming Endowment Trust) | Open; deadline 17 January 2027; free application. Five ventures receive ₦1 million bootcamp grants each; total programme pool ₦55 million, with competitive ₦30 million and ₦20 million showcase awards. | Nigerian deep-tech ventures need a working PoC, scientific/engineering differentiation, at least one technically qualified founder/core team member, legitimate IP access and commercial potential. GET's own public communication states that pure AI software applications do not qualify. AI EduConnect Africa currently appears to be an AI education software product built on a third-party LLM, so it is **not a good fit as currently constituted**. Do not apply unless GET confirms that a separately demonstrable proprietary/deep-tech component qualifies. |
| Echoing Green Talent Platform | Free, year-round entry; submit by 31 March 2027 for the first intake. | Founder-led social innovation; no incorporation required. This is not the Fellowship application and provides no immediate grant, but accepted members can be invited to apply when the Fellowship opens. |
| Student Venture Capital Grant (Federal Ministry of Education) | Current application portal advertises up to ₦50 million in milestone-based grant funding. | Applicant/team must include a currently enrolled Nigerian tertiary student at 300 level or equivalent as team lead, and the project/business must have CAC registration. The project founder is not currently known to meet the student-lead requirement; a qualified student partner could be explored. |
| ACE Innovate Phase 2 Lot A (Nigeria) | Open EOI; deadline 7 January 2027. | Institutional programme for eligible Nigerian universities/centres and partnerships, not a direct individual startup grant. A public university/polytechnic must lead and meet the country-sector and institutional criteria. |

Official links:
- GETAccelerated: https://getgrantprogram.groomingendowment.org/acceleratedEvents (official application portal); GET's public LinkedIn notice says pure AI software applications do not qualify.
- Echoing Green Talent Platform: https://echoinggreen.org/fellowship/talent-platform/
- Student Venture Capital Grant: https://svcg.education.gov.ng/
- ACE Innovate portal: https://proposals.ace.aau.org/

### Free or credit-based technical support (conditional)

| Programme | Benefit | Main conditions / caution |
|---|---|---|
| Microsoft for Startups | US$200 starter credits are available on the no-referral route; potential increases up to US$150,000 based on progress and eligibility. | Requires a privately held, for-profit company that owns the software product and registered startup details. Azure setup asks for payment information and the sponsorship converts to pay-as-you-go when credits expire or are used; it is not a zero-risk free hosting plan. |
| NVIDIA Inception | Free membership, technical learning, partner offers, potential cloud-credit offers, investor ecosystem access. | Company must be officially incorporated, under 10 years old, actively founder-operated, with a clear use case for NVIDIA technology. |
| Google for Startups Cloud Program | Pre-funded builders may qualify for the US$2,000 Start tier; eligible funded startups may qualify for US$200,000–US$350,000 in Cloud credits over two years. | Start tier requires a working MVP, business model, a company founded within two years and plans to seek venture funding. The funded tiers require Pre-Seed to Series A backing and company age criteria. The application asks for a billing account and business email matching the public website domain; it also screens for an active site describing the company, founder/team and product, and may reject a site with a high volume of AI-generated content. The current GitHub Pages domain and absence of a verified project-domain email are practical blockers. Do not assume credits cover direct Gemini API calls through AI Studio. |
| AWS Activate Founders | Up to US$5,000 in AWS credits (starts at US$1,000 for eligible founders). | Requires an AWS account on a Paid Tier Plan and other startup criteria. This is not zero-risk free hosting; avoid migration or paid usage without an approved budget. |

Official links:
- Microsoft: https://www.microsoft.com/startups
- NVIDIA: https://www.nvidia.com/en-us/startups/
- Google Cloud: https://cloud.google.com/startup
- AWS Activate: https://aws.amazon.com/startups/credits/

### Watchlist / not currently open

- CcHUB / Mastercard Foundation EdTech Fellowship: highly relevant Nigerian EdTech support with up to US$100,000 equity-free funding in the latest programme description, but the latest cohort has already selected its 12 startups. Watch for the next call: https://futureoflearning.cchub.africa/
- Google for Startups Accelerator: Africa: 2026 application window closed 18 March 2026; growth-stage, traction and technical leadership are expected. Watch next cycle: https://startup.google.com/programs/accelerator/africa/
- 2027 Tools Competition: Phase II proposals are due 21 January 2027, but initial Phase I entries closed 13 October 2026 and only selected entrants were invited on 24 November. Apply to Phase II only if AI EduConnect submitted Phase I and received an invitation: https://tools-competition.org/27-official-rules/
- GSMA Innovation Fund for AI-Enabled Financial Health: closed 17 December 2026 and focused on AI/mobile solutions for financial health, so it is not a current fit for this education product.
- NITDA National AI Innovation Challenge 2026: closed 12 October 2026 and required genuine N-ATLAS integration. The current product uses Gemini; do not claim eligibility without a separately approved N-ATLAS integration.
- Bet9ja Foundation ScaleUp: current application page says applications are closed.
- UNICEF's old AI/ML digital-services call: deadline was 2 August 2021; it is not a current open grant.

## 7. Recommended sequence

1. Connect an authorised Render integration or provide access to the Render service dashboard so the deployed commit, health, logs, configuration and response headers can be verified.
2. Merge and publish the explicit AI-processing consent safeguard after all CI checks pass.
3. Complete the child-data/privacy review and provide a monitored project contact email.
4. Finish the subject-by-subject curriculum mapping and arrange independent teacher/native-speaker review.
5. Prepare a free PWA and test offline Learning Hub access without caching prompts, files or AI answers.
6. Build Android and iOS app packages only after the product has meaningful native/offline value and the privacy/age model is settled.
7. Prepare the GETAccelerated eligibility evidence and Echoing Green Talent Platform profile. Explore the student-led S-VCG route only if a qualified current tertiary student and CAC-registered entity are available.
8. Submit to stores only after developer accounts, signing, tester requirements, policy declarations and final review are ready.

**No application, paid developer membership, new cloud subscription, provider migration or legal declaration should be submitted automatically.** Each requires accurate applicant information and the account holder's final confirmation.
