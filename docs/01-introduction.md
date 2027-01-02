## 1. Introduction 

### 1.1 Background 

Modern enterprises rapidly adopt digital workflows, cloud infrastructure, cybersecurity protocols, and workplace AI tools. However, organizational capability often lags far behind software procurement. Organizations invest heavily in tool licenses and training subscriptions without an objective mechanism to measure whether employees actually possess practical workplace competencies—such as writing structured prompts, sanitizing sensitive credentials before AI input, verifying hallucinated claims, hardening cloud IAM policies, or applying domain governance standards. 

Conventional corporate Learning Management Systems (LMS) approach upskilling backward: every employee is assigned the exact same static library of long video courses regardless of their existing strengths or real blind spots. Experienced practitioners waste hours skipping through introductory concepts, while learners with critical gaps watch passive videos without hands-on feedback. Worse still, many enterprise training platforms lack true multi-tenant database isolation, weaken session security with browser-accessible tokens, or inflate executive dashboards by counting video clicks as "readiness." 

Velmiq (AI Skills Assessment & Development Platform) was engineered to solve these gaps through a structured, measurable, and tenant-isolated web platform that diagnoses exact competency gaps first, prescribes targeted multi-format training second, and verifies mastery at an objective 80%+ certification threshold. 

### 1.2 Purpose and Overview 

The purpose of Velmiq is to give organizations a unified multi-tenant workspace where Organization Administrators and delegated Sub-Admins can design skill frameworks, administer universal diagnostic assessments, publish video/reading/file-based courses, and monitor verified team readiness, while Employees receive clear step-by-step guidance from baseline diagnosis to certification.

##### Overview of System Workflow 

1. Multi-Tenant Organization Provisioning: A platform Superadmin provisions isolated organization tenants ( organizations ) and invites each Organization Admin via a cryptographically signed single-use activation link. Each newly created organization automatically receives an optional 8- competency starter AI readiness catalog (8 video courses + 8 mixed-format assessments totaling 76 questions), and can create unlimited custom skills across any domain. 

2. Organization LMS Studio (Domain-Agnostic): Organization Admins (or permitted Sub-Admins) define custom skills ( organization_competencies ), upload downloadable study materials ( PDF , TXT , MD , DOCX , PPTX , CSV stored securely in PostgreSQL learning_materials ), author multi- 

lesson courses combining YouTube/MP4 videos and reading guides with interactive mastery tests, and publish Universal Entry Tests ( is_universal = true ) and Certification Exams. 

3. Universal Entry Diagnostic & Hybrid Groq AI Skill-Gap Engine: Newly activated and active employees take their assigned Universal Entry Diagnostic. Multiple-choice ( mcq ), multi-select ( multi_select ), and hands-on writing tasks ( typing ) are evaluated deterministically by rubric engines. Velmiq then passes competency percentages, missed question prompts, and the organization's active course/exam catalog to Groq LLM ( llama-3.3-70b-versatile ) (with an automatic deterministic fallback) to explain why each skill scored below 80% , generate a tailored study roadmap, and auto-enroll the employee in the corresponding gap courses and certification exams. 

4. Guided Remediation & 80%+ Certification: Employees complete recommended courses in a 5- step Course Studio (video briefing, reading guide & downloadable study files, examples/case studies, action checklist, and skill mastery test), reinforce speed in the Skill Arena, and earn verifiable certificates ( VLM-... ) and achievement badges upon scoring >= 80% on Certification Exams. 

5. Truthful Intelligence & Governance: Every organization's data is separated by PostgreSQL ENABLE + FORCE ROW LEVEL SECURITY ( app.current_organization_id ), protected by Argon2id 

password hashing, HMAC-SHA256 server-side cookie sessions, X-CSRF-Token validation, antiescalation Sub-Admin permissions, and immutable audit logs. 

### 1.3 Target Audience 

- Academic Evaluators & Faculty Guides at FCAIT, GLS University reviewing system design, security architecture, database normalization, and implementation depth for Capstone Project – I. 

- Organization & L&D Administrators seeking a measurable, domain-flexible diagnostic and remediation platform. 

- Software Engineers & Maintainers extending Velmiq's backend services, PostgreSQL migrations, Groq LLM integrations, or React dashboards. 

### 1.4 Report Organization 

|Chapter|Document|Contents Covered|
|---|---|---|
|0|Cover, Certificate & Abstract|Cover page, certificate reference, acknowledgement,<br>abstract, index|
|1|Introduction|Background, platform purpose, end-to-end overview,<br>audience|
|2|Project Definition|Problem statement, objectives, scope, constraints,<br>deliverables|
|3|Project Profile|Official Group 08 profile, technologies, live production<br>links|
|4|Tools and Technology|Technical stack rationale, libraries, environment config,<br>hosting|
|5|Feasibility Study|Technical, economic, operational, schedule, legal & risk<br>assessment|
|6|Modules of the System|10 backend route modules and full REST API endpoint<br>inventory|
|7|Features of the System|Detailed features by role, LMS studio, Groq AI coach &<br>safeguards|
|8|Users of the System|4-tier RBAC hierarchy and all 24 granular permissions|
|9|Architecture Diagram|Deployment topology, first-party cookie proxy & Groq<br>pipeline|
|10|UML Diagrams|Use Case, Class, Sequence, and Activity UML<br>diagrams|
|11|Database Design|Relational ER model, RLS policy design & 25-table<br>Data Dictionary|
|12|GUI Design|Complete route map and screen-by-screen UI<br>specifications|
|13|MIS Reports Design|MIS analytics dashboards, Groq diagnosis reports &<br>CSV exports|
|14|Conclusion and Future Scope|Summary, objectives verification, testing evidence &<br>future scope|
|15|Security and Testing|Security architecture deep dive & 33<br>pytest<br>integration tests|
