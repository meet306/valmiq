# VELMIQ
### AI Skills Assessment & Development Platform

**Capstone Project â€“ I Report**

Submitted as Partial Fulfilment of  
**Master of Computer Applications (Semester â€“ I)**

---

## Developed By (Group 08)

| Enrollment Number | Student Name |
|---|---|
| `202600719010102` | **Patel Heer Hiteshbhai** |
| `202600719010090` | **Mujavadiya Shreya Kuldeep** |
| `202600719010103` | **Patel Meet Rajendrabhai** |
| `202600719010113` | **Sisodiya Adityarajsinh Sajjansinh** |
| `202600719010117` | **Suthar Rudra Narendrabhai** |

**Under Guidance of**  
**Ms. Krupa Shah**, Internal Guide  
**Dr. Devarshi Mehta**, Project Coordinator  
**Dr. Harshal Arolkar**, Head, PG Programme  

Faculty of Computer Applications & Information Technology (FCAIT)  
**GLS University**, Ahmedabad â€“ 380 006, Gujarat, India  
Academic Year: **2026â€“2027**  

---

## CERTIFICATE REFERENCE

The signed institutional certificate for **Group 08** (*"VELMIQ: AI Skills Assessment & Development Platform"*, dated **January 8, 2027**) is preserved at [Certificate.pdf](../Certificate.pdf). For college portal submission, export/attach a copy named `GrpNo_08_College_Certificate.pdf`.

---

## ACKNOWLEDGEMENT

We express our sincere gratitude to **GLS University** and the **Faculty of Computer Applications & Information Technology (FCAIT)** for providing the academic environment, computing infrastructure, and guidance required to design, implement, test, and deploy our Capstone Project â€“ I.

We are especially grateful to our Internal Guide, **Ms. Krupa Shah**, for her continuous mentorship, constructive feedback, and architectural guidance throughout the planning, database modeling, security design, testing, and documentation of **Velmiq**. We also extend our sincere thanks to **Dr. Devarshi Mehta** (Project Coordinator) and **Dr. Harshal Arolkar** (Head, PG Programme) for their leadership, coordination, and support.

We also appreciate the collaboration among all Group 08 team members and classmates whose constructive peer reviews helped refine the diagnostic workflows, user experience, and analytical clarity of the platform. Building Velmiq provided deep hands-on experience in multi-tenant PostgreSQL architecture, FastAPI engineering, hybrid AI integration, automated test verification, and cloud deployment.

**With Thanks to All â€” Group 08**

---

## ABSTRACT

**Velmiq: AI Skills Assessment & Development Platform** is a multi-tenant enterprise Learning Management, Skill-Gap Diagnosis, and Certification platform engineered to eliminate the inefficiency of generic "one-size-fits-all" workplace training. Traditional training portals assign identical video playlists to every employee regardless of prior knowledge, rely almost exclusively on shallow multiple-choice quizzes, and distort leadership reporting with vanity metrics such as mixing participation points with actual skill mastery or averaging unassessed employees as `0%`.

Velmiq solves these problems through a closed-loop **Diagnose â†’ Remediate â†’ Certify** workflow powered by a modern full-stack architecture: **React 18, Vite 6, and Tailwind CSS 3** on the frontend (hosted on **Cloudflare Pages** with a same-origin Cloudflare Worker `/api/*` cookie proxy), **Python 3.11 and FastAPI** on the backend (deployed via Docker on **Render**), and a **25-table PostgreSQL schema** protected at the storage layer by **`ENABLE` + `FORCE ROW LEVEL SECURITY` (RLS)**.

Unlike fixed-syllabus platforms, Velmiq includes a **domain-agnostic Organization LMS Studio** enabling Organization Administrators and permitted Sub-Admins to define custom skills in any subject area (engineering, cloud security, compliance, sales, or AI), upload downloadable study files (`PDF`, `TXT`, `MD`, `DOCX`, `PPTX`, `CSV` persisted in PostgreSQL), build multi-lesson courses combining YouTube/MP4 videos and reading guides, and publish **Universal Entry Tests** (`is_universal = true`) alongside **Certification Exams** (`>= 80%` threshold). When an employee submits an assessment, Velmiq grades multiple-choice, multi-select, and hands-on typing prompts deterministically using rubric groups and forbidden-pattern checks, then invokes a hybrid **Groq LLM (`llama-3.3-70b-versatile`) + deterministic fallback** engine to diagnose missed concepts, explain skill gaps, generate a personalized study roadmap, and automatically enroll the employee in matching courses and certification exams. Passing a certification exam at `80%+` unlocks a verifiable certificate (`VLM-...`) and achievement badges. All core security boundaries, RBAC anti-escalation rules, deterministic grading rubrics, multi-tenant RLS isolation, and Groq fallback behaviors are verified by **33 automated `pytest` integration tests**.

**Keywords:** Multi-Tenant LMS, Skill-Gap Diagnosis, FastAPI, PostgreSQL Row-Level Security, React 18, Deterministic Rubric Grading, Groq LLM API, Enterprise Certification, Role-Based Access Control.

---

## TABLE OF CONTENTS (INDEX)

| Sr. No. | Chapter / Document | Focus Area |
|---|---|---|
| 1 | [01-INTRODUCTION.md](01-INTRODUCTION.md) | Background, motivation, purpose, audience, report structure |
| 2 | [02-PROJECT-DEFINITION.md](02-PROJECT-DEFINITION.md) | Problem statement, objectives, scope, assumptions, deliverables |
| 3 | [03-PROJECT-PROFILE.md](03-PROJECT-PROFILE.md) | Academic metadata, team Group 08, tech stack, live & GitHub URLs |
| 4 | [04-TOOLS-AND-TECHNOLOGY.md](04-TOOLS-AND-TECHNOLOGY.md) | Stack justification, libraries, environment variables, deployment setup |
| 5 | [05-FEASIBILITY-STUDY.md](05-FEASIBILITY-STUDY.md) | Technical, economic, operational, 14-week schedule, legal & risk matrix |
| 6 | [06-MODULES-OF-THE-SYSTEM.md](06-MODULES-OF-THE-SYSTEM.md) | Complete module catalogue and exact FastAPI endpoint inventory |
| 7 | [07-FEATURES-OF-THE-SYSTEM.md](07-FEATURES-OF-THE-SYSTEM.md) | Role-by-role functional capabilities, LMS studio, Groq AI & security |
| 8 | [08-USERS-OF-THE-SYSTEM.md](08-USERS-OF-THE-SYSTEM.md) | 4 system roles, 25 granular RBAC permissions & anti-escalation matrix |
| 9 | [09-ARCHITECTURE-DIAGRAM.md](09-ARCHITECTURE-DIAGRAM.md) | Layered system architecture, Cloudflare cookie proxy, Groq hybrid flow |
| 10 | [10-UML-DIAGRAMS.md](10-UML-DIAGRAMS.md) | Use Case, Class, Sequence, and Activity diagrams (images + Mermaid) |
| 11 | [11-DATABASE-DESIGN.md](11-DATABASE-DESIGN.md) | PostgreSQL RLS schema, ER view & complete 25-table Data Dictionary |
| 12 | [12-GUI-DESIGN.md](12-GUI-DESIGN.md) | Frontend route inventory & structured screen specifications |
| 13 | [13-MIS-REPORTS-DESIGN.md](13-MIS-REPORTS-DESIGN.md) | Organization/Executive dashboards, Groq study plans, CSV exports & audits |
| 14 | [14-CONCLUSION-AND-FUTURE-SCOPE.md](14-CONCLUSION-AND-FUTURE-SCOPE.md) | Summary, objectives achieved, testing overview, limitations & roadmap |
| 15 | [15-SECURITY-AND-TESTING.md](15-SECURITY-AND-TESTING.md) | Deep-dive on RLS isolation, Argon2/HMAC/CSRF & 33 `pytest` cases |


---

# 1. Introduction

## 1.1 Background

Modern enterprises rapidly adopt digital workflows, cloud infrastructure, cybersecurity protocols, and workplace AI tools. However, organizational capability often lags far behind software procurement. Organizations invest heavily in tool licenses and training subscriptions without an objective mechanism to measure whether employees actually possess practical workplace competenciesâ€”such as writing structured prompts, sanitizing sensitive credentials before AI input, verifying hallucinated claims, hardening cloud IAM policies, or applying domain governance standards.

Conventional corporate Learning Management Systems (LMS) approach upskilling backward: every employee is assigned the exact same static library of long video courses regardless of their existing strengths or real blind spots. Experienced practitioners waste hours skipping through introductory concepts, while learners with critical gaps watch passive videos without hands-on feedback. Worse still, many enterprise training platforms lack true multi-tenant database isolation, weaken session security with browser-accessible tokens, or inflate executive dashboards by counting video clicks as "readiness."

**Velmiq** (*AI Skills Assessment & Development Platform*) was engineered to solve these gaps through a structured, measurable, and tenant-isolated web platform that diagnoses exact competency gaps first, prescribes targeted multi-format training second, and verifies mastery at an objective `80%+` certification threshold.

## 1.2 Purpose and Overview

The purpose of **Velmiq** is to give organizations a unified multi-tenant workspace where **Organization Administrators** and delegated **Sub-Admins** can design skill frameworks, administer universal diagnostic assessments, publish video/reading/file-based courses, and monitor verified team readiness, while **Employees** receive clear step-by-step guidance from baseline diagnosis to certification.

### Overview of System Workflow

1. **Multi-Tenant Organization Provisioning:** A platform **Superadmin** provisions isolated organization tenants (`organizations`) and invites each Organization Admin via a cryptographically signed single-use activation link. Each newly created organization automatically receives an optional 8-competency starter AI readiness catalog (8 video courses + 8 mixed-format assessments totaling 76 questions), and can create unlimited custom skills across any domain.
2. **Organization LMS Studio (Domain-Agnostic):** Organization Admins (or permitted Sub-Admins) define custom skills (`organization_competencies`), upload downloadable study materials (`PDF`, `TXT`, `MD`, `DOCX`, `PPTX`, `CSV` stored securely in PostgreSQL `learning_materials`), author multi-lesson courses combining YouTube/MP4 videos and reading guides with interactive mastery tests, and publish **Universal Entry Tests** (`is_universal = true`) and **Certification Exams**.
3. **Universal Entry Diagnostic & Hybrid Groq AI Skill-Gap Engine:** Newly activated and active employees take their assigned **Universal Entry Diagnostic**. Multiple-choice (`mcq`), multi-select (`multi_select`), and hands-on writing tasks (`typing`) are evaluated deterministically by rubric engines. Velmiq then passes competency percentages, missed question prompts, and the organization's active course/exam catalog to **Groq LLM (`llama-3.3-70b-versatile`)** (with an automatic deterministic fallback) to explain *why* each skill scored below `80%`, generate a tailored study roadmap, and auto-enroll the employee in the corresponding gap courses and certification exams.
4. **Guided Remediation & 80%+ Certification:** Employees complete recommended courses in a 5-step Course Studio (video briefing, reading guide & downloadable study files, examples/case studies, action checklist, and skill mastery test), reinforce speed in the **Skill Arena**, and earn verifiable certificates (`VLM-...`) and achievement badges upon scoring `>= 80%` on Certification Exams.
5. **Truthful Intelligence & Governance:** Every organization's data is separated by PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` (`app.current_organization_id`), protected by Argon2id password hashing, HMAC-SHA256 server-side cookie sessions, `X-CSRF-Token` validation, anti-escalation Sub-Admin permissions, and immutable audit logs.

## 1.3 Target Audience

This project report is prepared for:
- **Academic Evaluators & Faculty Guides** at FCAIT, GLS University reviewing system design, security architecture, database normalization, and implementation depth for Capstone Project â€“ I.
- **Organization & L&D Administrators** seeking a measurable, domain-flexible diagnostic and remediation platform.
- **Software Engineers & Maintainers** extending Velmiq's backend services, PostgreSQL migrations, Groq LLM integrations, or React dashboards.

## 1.4 Report Organization

| Chapter | Document | Contents Covered |
|---|---|---|
| 0 | [00-COVER-ACKNOWLEDGEMENT-ABSTRACT.md](00-COVER-ACKNOWLEDGEMENT-ABSTRACT.md) | Cover page, certificate reference, acknowledgement, abstract, index |
| 1 | [01-INTRODUCTION.md](01-INTRODUCTION.md) | Background, platform purpose, end-to-end overview, audience |
| 2 | [02-PROJECT-DEFINITION.md](02-PROJECT-DEFINITION.md) | Problem statement, objectives, scope, constraints, deliverables |
| 3 | [03-PROJECT-PROFILE.md](03-PROJECT-PROFILE.md) | Official Group 08 profile, technologies, live production links |
| 4 | [04-TOOLS-AND-TECHNOLOGY.md](04-TOOLS-AND-TECHNOLOGY.md) | Technical stack rationale, libraries, environment config, hosting |
| 5 | [05-FEASIBILITY-STUDY.md](05-FEASIBILITY-STUDY.md) | Technical, economic, operational, schedule, legal & risk assessment |
| 6 | [06-MODULES-OF-THE-SYSTEM.md](06-MODULES-OF-THE-SYSTEM.md) | 10 backend route modules and full REST API endpoint inventory |
| 7 | [07-FEATURES-OF-THE-SYSTEM.md](07-FEATURES-OF-THE-SYSTEM.md) | Detailed features by role, LMS studio, Groq AI coach & safeguards |
| 8 | [08-USERS-OF-THE-SYSTEM.md](08-USERS-OF-THE-SYSTEM.md) | 4-tier RBAC hierarchy and all 25 granular permissions |
| 9 | [09-ARCHITECTURE-DIAGRAM.md](09-ARCHITECTURE-DIAGRAM.md) | Deployment topology, first-party cookie proxy & Groq pipeline |
| 10 | [10-UML-DIAGRAMS.md](10-UML-DIAGRAMS.md) | Use Case, Class, Sequence, and Activity UML diagrams |
| 11 | [11-DATABASE-DESIGN.md](11-DATABASE-DESIGN.md) | Relational ER model, RLS policy design & 25-table Data Dictionary |
| 12 | [12-GUI-DESIGN.md](12-GUI-DESIGN.md) | Complete route map and screen-by-screen UI specifications |
| 13 | [13-MIS-REPORTS-DESIGN.md](13-MIS-REPORTS-DESIGN.md) | MIS analytics dashboards, Groq diagnosis reports & CSV exports |
| 14 | [14-CONCLUSION-AND-FUTURE-SCOPE.md](14-CONCLUSION-AND-FUTURE-SCOPE.md) | Summary, objectives verification, testing evidence & future scope |
| 15 | [15-SECURITY-AND-TESTING.md](15-SECURITY-AND-TESTING.md) | Security architecture deep dive & 33 `pytest` integration tests |


---

# 2. Project Definition

## 2.1 Problem Statement

Organizations training teams in technical, security, compliance, and AI-enabled workflows face four recurring systemic problems:

1. **Untargeted "Playlist" Training:** Conventional training portals require every employee to watch the same course sequence without first measuring what they already know, causing low engagement and wasted engineering hours.
2. **Shallow Multiple-Choice Evaluations:** Traditional quizzes test recall rather than applied competenceâ€”they cannot confirm whether an employee can spot a leaked API secret in a log, draft a constrained prompt, or review a risky automated refund workflow.
3. **False & Distorted Readiness Metrics:** Many LMS dashboards mix casual gamification XP with mastery scores, count unassessed employees as `0%` in organization averages, or mix administrators onto employee leaderboards, hiding true departmental skill gaps.
4. **Weak Multi-Tenant Isolation & Ephemeral File Loss:** Small-team applications frequently omit database-level tenant boundaries or write uploaded PDFs to local container disks that vanish upon cloud redeployment.

**Proposed Solution:**  
Velmiq addresses every one of these gaps by pairing **deterministic rubric-based skills diagnostics** with a **domain-agnostic LMS Studio**, **Groq LLM gap diagnosis & study coaching**, **PostgreSQL Row-Level Security (RLS)** across all tenant tables, and **PostgreSQL-backed downloadable study materials**, leading learners through a clear closed loop: **Universal Diagnostic â†’ Skill-Gap Analysis â†’ Guided Courses & Files â†’ 80%+ Certification**.

## 2.2 Objectives

1. **Enforce Strict Multi-Tenant Security:** Isolate every organization's users, assessments, responses, study files, and analytics using PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` bound per transaction alongside server-side HMAC sessions and CSRF protection.
2. **Deliver Granular Anti-Escalation RBAC:** Support four clear system tiers (`SUPERADMIN`, `ORGANIZATION_ADMIN`, delegated `SUB_ADMIN` with 25 granular permissions, and `EMPLOYEE`) while preventing privilege escalation.
3. **Measure Applied Skills Deterministically:** Combine scenario choice (`mcq`), multi-select (`multi_select`), and free-text practical tasks (`typing`) graded against explicit keyword rubrics and forbidden patterns (`>= 80%` certification gate).
4. **Personalize Remediation via Hybrid Groq AI:** Use `llama-3.3-70b-versatile` via the Groq Chat Completions API (backed by a zero-dependency deterministic engine) to inspect missed questions, explain skill gaps, recommend exact org courses/exams, and auto-enroll employees.
5. **Support Unlimited Custom Domains:** Allow Organization Admins to define custom skills in any discipline, upload study documents (`PDF`, `TXT`, `MD`, `DOCX`, `PPTX`, `CSV`), build video/text lessons, and publish Universal Tests or Certification Exams.
6. **Maintain Metric Integrity & Gamified Engagement:** Keep participation XP, streaks, and badges strictly separate from competency readiness (`velmiq_score`), never invent scores for unassessed employees, and exclude non-employee accounts from team leaderboards.

## 2.3 Scope

### In Scope
- Public product landing page with interactive diagnostic simulator, competency overview, and role portal showcase (`/`).
- Secure invitation-based onboarding, password reset, self-service profile & password management, and single-page login with organization auto-discovery.
- Superadmin platform administration (tenant lifecycle management, platform analytics, audit logs, and multi-factor platform reset).
- Organization Admin & Sub-Admin LMS Studio (custom skills/subjects catalog, file vault upload/download, multi-lesson course builder, Universal Entry Test builder, Certification Exam builder, targeted or org-wide bulk assignments, and 8-skill starter AI curriculum seeding).
- Organization Intelligence, Executive Intelligence, per-employee drill-downs, activity feeds, and sanitized CSV analytics export.
- Employee Portal flow: Overview dashboard with Groq AI Study Plan, Baseline & Certification Exam center with rubric feedback, 5-step Video & File Course Studio, Printable Certificates (`VLM-...`) & Badge Vault, 2-minute Skill Arena practice drills, and Employee-only Leaderboard.

### Out of Scope
- Native iOS/Android mobile binaries (the platform is a responsive web application accessible on desktop and mobile browsers).
- Custom LLM pre-training or fine-tuning (Velmiq consumes Groq inference APIs for diagnostic coaching while maintaining 100% deterministic grading).
- Paid e-commerce billing/payment gateways or live SCORM 1.2 legacy zip ingestion.

## 2.4 Assumptions and Constraints

- Organizations and employees access Velmiq via modern desktop or mobile browsers with HTTPS connectivity.
- Production deployment relies on PostgreSQL (with a non-superuser role `velmiq_app` so `FORCE ROW LEVEL SECURITY` executes on queries) and transactional email delivery via Brevo HTTPS API (or Resend/SMTP fallback).
- Live Groq LLM recommendations require a valid `GROQ_API_KEY`; when absent or unreachable, Velmiq falls back seamlessly to its deterministic gap analysis engine without blocking test submission.
- Uploaded study materials are capped at `10 MB` per file in the backend (`8 MB` prompt in UI) to maintain fast PostgreSQL blob persistence and download throughput.

## 2.5 Deliverables

1. Complete full-stack source code (`backend/` FastAPI service + `frontend/` React Vite SPA + Cloudflare Proxy Function).
2. Alembic relational schema migrations (`0001` through `0007`) with Row-Level Security enforcement across 25 PostgreSQL tables.
3. Automated backend test suite (`pytest`, **33 passing integration & security tests**) and production frontend bundle (`vite build`).
4. Live cloud deployment (`https://valmiq.pages.dev` frontend + `https://velmiq-api.onrender.com` API) and GitHub repository (`https://github.com/meet306/valmiq`).
5. Complete Capstone Project â€“ I documentation report (`docs/report/`), UML diagrams, Data Dictionary, Presentation materials, and signed College Certificate ([Certificate.pdf](../Certificate.pdf)).


---

# 3. Project Profile

| Attribute | Project Details |
|---|---|
| **Project Title** | **VELMIQ: AI Skills Assessment & Development Platform** |
| **Project Type** | Capstone Project â€“ I |
| **Programme** | Master of Computer Applications (MCA), Semester â€“ I |
| **Domain** | Enterprise EdTech, Competency Assessment, Personalized LMS & Skill Analytics |
| **Platform** | Multi-Tenant Responsive Web Application |
| **Team (Group 08)** | â€¢ Patel Heer Hiteshbhai (`202600719010102`)<br>â€¢ Mujavadiya Shreya Kuldeep (`202600719010090`)<br>â€¢ Patel Meet Rajendrabhai (`202600719010103`)<br>â€¢ Sisodiya Adityarajsinh Sajjansinh (`202600719010113`)<br>â€¢ Suthar Rudra Narendrabhai (`202600719010117`) |
| **Internal Guide** | Ms. Krupa Shah |
| **Project Coordinator** | Dr. Devarshi Mehta |
| **Head, PG Programme** | Dr. Harshal Arolkar |
| **Faculty** | Faculty of Computer Applications & Information Technology (FCAIT) |
| **Institution** | GLS University, Ahmedabad â€“ 380 006, Gujarat, India |
| **Academic Year** | 2026â€“2027 (Certificate Date: January 8, 2027) |
| **Duration** | 14 Weeks |
| **Frontend Stack** | React `18.3.1`, Vite `6.0.11`, Tailwind CSS `3.4.17`, React Router DOM `6.28.0`, Axios `1.7.9`, Lucide React `0.468.0` |
| **Backend Stack** | Python `3.11`, FastAPI `0.141+`, Uvicorn, SQLAlchemy `2.0`, Alembic, Pydantic `2.11`, `argon2-cffi`, `pytest` + `httpx` |
| **Database & Security** | PostgreSQL `16+` (25 relational tables), PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` (`velmiq_app` non-superuser role), HMAC-SHA256 Sessions, `HttpOnly` Cookies + Double-Submit CSRF |
| **AI & External Services** | Groq Chat Completions API (`llama-3.3-70b-versatile` with deterministic rubric fallback), Brevo HTTPS Email API (with Resend & SMTP fallbacks) |
| **Cloud Hosting** | Frontend & Same-Origin `/api/*` Proxy on **Cloudflare Pages** (`https://valmiq.pages.dev`)<br>Backend & PostgreSQL on **Render** (`https://velmiq-api.onrender.com`) |
| **Source Code Repository** | https://github.com/meet306/valmiq |


---

# 4. Tools and Technology

## 4.1 Technology Stack and Engineering Justification

| Layer | Technology / Library | Justification & Trade-Off Analysis |
|---|---|---|
| **Frontend UI** | **React 18.3 + Vite 6.0** | Component-driven SPA with fast Hot Module Replacement and clean code bundling. Requires client route guards synchronized with server RBAC verification. |
| **Styling & Icons** | **Tailwind CSS 3.4 + Lucide React** | High-contrast utility-first styling ensures consistent light enterprise aesthetics (`#FFFFFF` / `#F8FAFC` / `#0F172A` / `#2563EB`) across desktop and mobile viewports. |
| **Routing & HTTP** | **React Router DOM 6.28 + Axios 1.7** | Role-guarded nested routes plus an Axios interceptor that enables `withCredentials: true` and automatically injects the `X-CSRF-Token` header on mutating requests. |
| **Backend API** | **Python 3.11 + FastAPI 0.141 + Pydantic 2.11** | High-performance async/sync Python APIs with strict Pydantic schema validation, automatic OpenAPI (`/docs`) generation, and clean dependency-injected RBAC guards. |
| **ORM & Migrations** | **SQLAlchemy 2.0 + Alembic** | Strongly typed ORM models paired with versioned schema migrations (`0001`â€“`0007`) ensuring deterministic upgrades across local SQLite tests and production PostgreSQL. |
| **Primary Database** | **PostgreSQL (25 Tables + Force RLS)** | ACID transactions, foreign keys, JSON columns (`lessons_json`, `ai_analysis_json`), binary file storage (`learning_materials.content_bytes`), and database-enforced tenant isolation via `FORCE ROW LEVEL SECURITY`. |
| **Password & Session Security** | **`argon2-cffi` + HMAC-SHA256 Sessions** | Memory-hard Argon2 password hashing resists brute-force attacks; server-side `user_sessions` store hashed session & CSRF tokens rather than stateless client JWTs, enabling instant session revocation. |
| **AI Coaching Engine** | **Groq LLM API (`llama-3.3-70b-versatile`) + Deterministic Fallback** | Low-latency structured JSON coaching on missed questions without maintaining self-hosted GPU clusters. Strict post-processing validates returned module/exam IDs against real PostgreSQL records; offline fallback guarantees uninterrupted availability. |
| **Transactional Email** | **Brevo HTTPS API + Resend / SMTP Fallback** | Cloud PaaS hosts often block outbound port 587/465 SMTP; HTTPS-based Brevo delivery ensures reliable invitation and password-reset emails in production. |
| **Edge Proxy** | **Cloudflare Pages Functions (`[[path]].js`)** | Proxies `/api/*` from `valmiq.pages.dev` to `velmiq-api.onrender.com` and rewrites `Set-Cookie` attributes so session and CSRF cookies stay strictly first-party without Safari/Chrome third-party cookie blocking. |
| **Automated Testing** | **`pytest` + FastAPI `TestClient` (`httpx`)** | End-to-end integration tests verify auth, RLS isolation, RBAC anti-escalation, grading rubrics, curriculum seeding, material downloads, and Groq gap analysis on ephemeral test databases. |

## 4.2 Development Tools & Runtime Configuration

- **IDE & Version Control:** Visual Studio Code / Antigravity, Git & GitHub (`main` branch).
- **Containerization:** Docker & Docker Compose (`postgres:16-alpine`, Python 3.11 FastAPI container, Nginx SPA container, and optional Cloudflare Tunnel profile).
- **CLI & Build Tooling:** `npm` (Node.js), `pip`, `alembic`, `pytest`, `npx wrangler pages deploy`.

### Backend Environment Variables (`backend/app/core/config.py`)

| Variable | Purpose |
|---|---|
| `ENVIRONMENT`, `APP_NAME` | Runtime mode (`development` / `production`) and platform title (`Velmiq`). |
| `DATABASE_URL` | PostgreSQL connection URI using non-superuser `velmiq_app` role in production/Docker so RLS executes. |
| `APP_SECRET_KEY` | High-entropy secret (`>= 32` chars) for HMAC-SHA256 hashing of sessions, invitations, and password-reset tokens. |
| `FRONTEND_URL`, `BACKEND_URL` | Canonical origins for CORS, cookie flags, and invitation email links. |
| `SUPERADMIN_USERNAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD` | Bootstrap credentials idempotently ensured by `init_superadmin` at container startup. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Optional Groq API credentials (`llama-3.3-70b-versatile` default) for personalized skill-gap analysis. |
| `BREVO_API_KEY`, `RESEND_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` | Ordered email delivery configuration (Brevo HTTPS â†’ Resend HTTPS â†’ SMTP). |

### Frontend Environment Variables (`frontend/`)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Optional API base URL (defaults to empty string `""` so production requests route cleanly through `/api/*` Cloudflare proxy). |
| `BACKEND_URL` *(Pages Function)* | Target Render origin (`https://velmiq-api.onrender.com`) read by `frontend/functions/api/[[path]].js`. |

## 4.3 Deployment Topology & Startup Lifecycle

1. **Backend (`https://velmiq-api.onrender.com`):** Pushing to `main` triggers Render's `backend/Dockerfile` build. On boot, `backend/entrypoint.sh` executes:
   - `alembic upgrade head` (applies schema migrations `0001`â€“`0007` including RLS policies),
   - `python -m app.cli.init_superadmin` (creates/verifies root Superadmin),
   - `python -m app.cli.seed_platform` (idempotently seeds system roles, 25 RBAC permissions, and demo tenant data if configured),
   - `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
2. **Frontend (`https://valmiq.pages.dev`):** Built via `npm run build` into `frontend/dist` and deployed via `npx wrangler pages deploy dist --project-name=valmiq --branch=main`, alongside the serverless Edge Proxy in `frontend/functions/api/[[path]].js`.


---

# 5. Feasibility Study

Before engineering **Velmiq**, technical, economic, operational, schedule, legal, and risk dimensions were evaluated to confirm viability for Capstone Project â€“ I and real multi-tenant deployment.

## 5.1 Technical Feasibility

- **Proven Stack:** FastAPI, SQLAlchemy 2.0, PostgreSQL, and React 18 cleanly satisfy multi-tenant REST APIs, complex analytics aggregation, binary file storage (`learning_materials`), and responsive client UI without introducing fragile microservice overhead.
- **Database Isolation:** PostgreSQL native Row-Level Security (`FORCE ROW LEVEL SECURITY`) guarantees tenant boundary enforcement directly inside the database engine, preventing accidental data leakage even if an application query omits a `WHERE organization_id = ...` clause.
- **AI Integration Without GPU Hosting:** Using Groq's inference API avoids local model training infrastructure while a built-in deterministic fallback guarantees the assessment pipeline never blocks if external AI calls time out or `GROQ_API_KEY` is unconfigured.

## 5.2 Economic Feasibility

- **Zero Licensing Cost:** All core frameworks (Python, FastAPI, PostgreSQL, React, Tailwind CSS, Vite, Docker) are open-source.
- **Cloud-Free-Tier Friendly:** Cloudflare Pages hosts the static React SPA and Edge API proxy at zero cost for standard traffic; Render Web Service + managed PostgreSQL free/starter plans host the Dockerized backend, while Groq offers developer API tiers suitable for low-token JSON skill-gap summaries.
- **Storage Efficiency:** Storing compact course PDFs/guides (up to `10 MB`) in PostgreSQL eliminates separate paid object-storage buckets for small-to-medium organizations.

## 5.3 Operational Feasibility

- **Clear Guided Navigation:** Users never face empty generic admin tables. Newly activated employees see a dynamic **Step 1 â†’ Step 2 â†’ Step 3** flow tailored to their exact diagnostic status, while Organization Admins operate a unified 4-tab LMS Studio (`1. Skills & Subjects`, `2. Course & File Studio`, `3. Universal & Exam Builder`, `4. Library & Assignments`).
- **Low Onboarding Friction:** Invitees activate accounts via one-click tokenized emails, and Organization Admins can bootstrap a full 8-skill starter curriculum with one button or author custom non-AI domain content immediately.

## 5.4 Project Schedule (14-Week Capstone Plan)

| Weeks | Phase | Key Engineering Deliverables |
|---|---|---|
| **1 â€“ 2** | Planning & Requirements | Domain research, 4-role RBAC specification, PostgreSQL multi-tenant RLS design, UI wireframes |
| **3 â€“ 5** | Core Auth & Multi-Tenancy | FastAPI project setup, Alembic migrations, Superadmin, Organization/Department/User IAM, Invite & Reset emails, `user_sessions` + CSRF |
| **6 â€“ 8** | Curriculum & Deterministic Grading | Competency catalog, 8 starter video courses, 76 mixed-type challenges (`mcq`, `typing`, `multi_select`), Skill Arena drills, Certificates (`80%+`) |
| **9 â€“ 10** | Analytics & Intelligence Engine | Unassessed-truth metrics, `EmployeeSkillSnapshot` trend tracking, Organization/Executive dashboards, sanitized CSV export, Leaderboard isolation |
| **11 â€“ 12** | Dynamic LMS Studio & Groq LLM | `organization_competencies`, `learning_materials` upload/download, `is_universal` entry tests, `groq_service.py` + fallback, synced Employee Portal |
| **13 â€“ 14** | Testing, Documentation & Cloud Release | Full `pytest` suite (**33 tests**), Cloudflare Pages Proxy + Render deployment verification, living `AGENTS.md`, Capstone Report & PPT |

## 5.5 Legal, Ethical, and Privacy Compliance

- **Data Minimization & Auditability:** Passwords use Argon2id, session/invite/reset tokens are stored strictly as SHA-256/HMAC hashes, and administrative actions (role edits, permission changes, exports, resets) are logged immutably in `audit_logs`.
- **CSV Formula Injection Mitigation:** Exported reports sanitize leading `=`, `+`, `-`, `@`, tab, and carriage-return characters to prevent Excel/Sheets formula injection.
- **No Unchecked AI Grading:** Ethical fairness requires that employee pass/fail scores (`80%+`) come from repeatable, auditable rubrics rather than stochastic LLM opinions; Groq is scoped strictly to study coaching and course/exam recommendations.

## 5.6 Risk Analysis & Mitigation Matrix

| Risk | Severity | Implemented Mitigation |
|---|---|---|
| **Cross-Tenant Data Leak** | Critical | `ENABLE` + `FORCE ROW LEVEL SECURITY` on every tenant table bound via `SET LOCAL app.current_organization_id` per transaction. |
| **Cross-Origin Cookie Rejection** | High | Cloudflare Pages Functions proxy (`/api/*`) keeps frontend requests and `HttpOnly` cookies on the exact same `valmiq.pages.dev` origin. |
| **Groq API Outage / Hallucinated Course IDs** | Medium | 15s HTTP timeout, deterministic `_deterministic_gap_analysis` fallback, and strict DB ID whitelisting on all returned recommendations. |
| **Privilege Escalation by Sub-Admins** | High | Server-side `require_permission(...)` guards plus explicit anti-escalation checks blocking self-modification or `ORGANIZATION_ADMIN` assignment. |
| **Loss of Uploaded Files on Container Restart** | Medium | Study files stored inside PostgreSQL `learning_materials.content_bytes` instead of ephemeral Render container filesystems. |
| **Metric Inflation on Dashboards** | Medium | Unassessed employees stay `UNASSESSED` (`null`) rather than `0%`; engagement XP never inflates `velmiq_score`. |

## 5.7 Overall Feasibility Conclusion

Velmiq is technically sound, economically viable on cloud infrastructure, operationally intuitive across all four user roles, and verified end-to-end for production academic demonstration.


---

# 6. Modules of the System

Velmiq's backend API in `backend/app/routes/` is cleanly organized into **10 modular FastAPI routers** under the `/api` namespace. Every authenticated endpoint resolves the caller's session via `HttpOnly` cookies, enforces `X-CSRF-Token` validation on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`), verifies granular RBAC permissions, and binds PostgreSQL Row-Level Security (`organization_id`) per transaction.

## 6.1 Module Catalogue

| Module Router | Prefix | Primary Purpose | Core Database Tables Touched |
|---|---|---|---|
| **Health** | `/api/health` | Service & PostgreSQL liveness probe | *(Database `SELECT 1`)* |
| **Auth** | `/api/auth` | Unified login, Superadmin login, logout, session identity (`/me`), invitation activation, password reset & password change | `users`, `organizations`, `user_sessions`, `invitation_tokens`, `password_reset_tokens`, `audit_logs` |
| **Superadmin** | `/api/superadmin` | Multi-tenant organization provisioning, detail view, suspend/activate, platform stats & multi-factor platform reset | `organizations`, `users`, `roles`, `invitation_tokens`, `audit_logs` |
| **Organizations** | `/api/organization` | Tenant self-profile view/update & Organization Overview dashboard stats | `organizations`, `users`, `departments`, `user_sessions`, `audit_logs` |
| **Departments** | `/api/departments` | Create, list, edit, and deactivate/delete organizational departments | `departments`, `users`, `audit_logs` |
| **Users & Sub-Admins** | `/api/users`, `/api/subadmins` | Employee & Sub-Admin onboarding, editing, activation/deactivation, and delegated permission management | `users`, `user_permissions`, `permissions`, `invitation_tokens`, `audit_logs` |
| **Invitations** | `/api/invitations` | Resend tokenized onboarding email invitations | `invitation_tokens`, `users`, `organizations`, `audit_logs` |
| **Permissions** | `/api/permissions` | List system permission catalog (25 permissions) & caller's effective permission set | `permissions`, `user_permissions` |
| **Learning & LMS Studio** | `/api/learning` | Custom skills, study file vault (`materials`), multi-lesson courses, Universal/Cert assessments, deterministic grading, Groq AI gap diagnosis, Skill Arena & Leaderboard | `organization_competencies`, `learning_materials`, `training_modules`, `module_assignments`, `assessments`, `assessment_questions`, `assessment_assignments`, `assessment_attempts`, `assessment_responses`, `game_attempts`, `learning_recommendations`, `employee_gamification_profiles`, `employee_badges` |
| **Analytics & Reports** | `/api/analytics` | Personal employee analytics, Org Intelligence, Executive Intelligence, employee drill-downs, activity feed, sanitized CSV export & platform metrics | `employee_skill_snapshots`, `assessment_attempts`, `assessment_responses`, `module_assignments`, `game_attempts`, `learning_recommendations`, `employee_activities`, `employee_badges`, `employee_gamification_profiles` |
| **Audit Logs** | `/api/audit-logs` | Paginated, filterable immutable audit trails for Superadmin & Org Admin | `audit_logs` |

---

## 6.2 Detailed API Endpoint Specifications

### 6.2.1 Authentication Module (`/api/auth`)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/auth/organizations` | List active organizations for optional org selection at login | Public |
| `POST` | `/api/auth/login` | Authenticate Employee, Sub Admin, Org Admin, or Superadmin (rate limited 10/min) and set `HttpOnly` cookies | Public |
| `POST` | `/api/auth/superadmin/login` | Dedicated Superadmin login (rate limited 8/min) | Public |
| `POST` | `/api/auth/logout` | Revoke active `user_sessions` record and clear cookies | Authenticated |
| `GET` | `/api/auth/me` | Return current authenticated user profile, organization & resolved permissions | Authenticated |
| `GET` | `/api/auth/invitation/verify` | Validate onboarding invitation token before password setup | Public |
| `POST` | `/api/auth/accept-invitation` | Set initial Argon2 password, activate account, auto-assign org universal curriculum | Public |
| `POST` | `/api/auth/forgot-password` | Request password reset email without user enumeration | Public |
| `GET` | `/api/auth/reset-password/verify` | Validate reset token status | Public |
| `POST` | `/api/auth/reset-password` | Set new password and revoke prior active sessions | Public |
| `POST` | `/api/auth/change-password` | Change password inside authenticated session after verifying current password | Authenticated |

### 6.2.2 Superadmin Module (`/api/superadmin`)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/superadmin/dashboard` | Retrieve platform-wide organization, user & audit counts | `SUPERADMIN` |
| `GET` | `/api/superadmin/organizations` | Paginated/filterable organization directory | `SUPERADMIN` |
| `POST` | `/api/superadmin/organizations` | Create new organization, initial Organization Admin, email invite, and seed 8-skill starter catalog | `SUPERADMIN` |
| `GET` | `/api/superadmin/organizations/{org_id}` | View single organization summary and member counts | `SUPERADMIN` |
| `PATCH` | `/api/superadmin/organizations/{org_id}` | Update organization metadata (`name`, `official_email`, `contact_number`, `address`) | `SUPERADMIN` |
| `PATCH` | `/api/superadmin/organizations/{org_id}/status` | Activate, suspend, or deactivate an organization | `SUPERADMIN` |
| `POST` | `/api/superadmin/platform-reset` | Protected reset requiring password + confirmation string `DELETE ALL PLATFORM DATA` | `SUPERADMIN` |

### 6.2.3 Organization, Departments, Users, Sub-Admins & Permissions
| Method | Endpoint | Purpose | Required Role / Permission |
|---|---|---|---|
| `GET` | `/api/organization` | View authenticated organization details | `organization.view` / Org Admin |
| `PATCH` | `/api/organization` | Update organization contact/address metadata | `organization.update` / Org Admin |
| `GET` | `/api/organization/dashboard` | Retrieve workspace KPIs (users, departments, pending invites) | Org Admin / Sub Admin |
| `GET` | `/api/departments` | List organization departments | `department.view` |
| `POST` | `/api/departments` | Create a new department | `department.create` |
| `PATCH` | `/api/departments/{department_id}` | Rename/update department or toggle status | `department.update` |
| `DELETE` | `/api/departments/{department_id}` | Remove/deactivate unused department | `department.delete` |
| `GET` | `/api/users/me` | Fetch own profile details | Authenticated |
| `PATCH` | `/api/users/me` | Update own `full_name` and `designation` | Authenticated |
| `GET` | `/api/users` | Paginated directory of employees (`role=EMPLOYEE`) | `employee.view` |
| `POST` | `/api/users` | Create employee and dispatch email invitation | `employee.create` |
| `GET` | `/api/users/{user_id}` | View specific employee record | `employee.view` |
| `PATCH` | `/api/users/{user_id}` | Update employee name, ID, department, or designation | `employee.update` |
| `PATCH` | `/api/users/{user_id}/status` | Activate or deactivate employee (`ACTIVE` / `INACTIVE`) | `employee.activate` / `employee.deactivate` |
| `GET` | `/api/subadmins` | List delegated Sub Admins | `subadmin.view` |
| `POST` | `/api/subadmins` | Create Sub Admin with initial granted permissions | `subadmin.create` |
| `GET` | `/api/subadmins/{user_id}/permissions` | Inspect granted permissions of a Sub Admin | `subadmin.view` |
| `PUT` | `/api/subadmins/{user_id}/permissions` | Replace Sub Admin permissions (subject to anti-escalation checks) | `subadmin.update` |
| `POST` | `/api/invitations/{invitation_id}/resend` | Re-issue and email a fresh onboarding link | `employee.create` / Org Admin |
| `GET` | `/api/permissions` | Return full catalog of 25 granular permissions grouped by domain | Authenticated Org Admin/Sub Admin |
| `GET` | `/api/permissions/me` | Return caller's effective permission strings | Authenticated |

### 6.2.4 Dynamic LMS Studio, Groq Gap Engine & Employee Learning (`/api/learning`)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/learning/competencies` | List combined 8 starter skills + org custom competencies (`organization_competencies`) | Authenticated Org User |
| `POST` | `/api/learning/competencies` | Create custom skill/subject in any workplace domain | `training.manage` / `assessment.manage` |
| `DELETE` | `/api/learning/competencies/{comp_key}` | Soft-delete/remove custom competency | `training.manage` / `assessment.manage` |
| `GET` | `/api/learning/materials` | List uploaded study files (optionally filtered by `module_id`) | `training.view` |
| `POST` | `/api/learning/materials` | Upload PDF/TXT/MD/DOCX/PPTX/CSV study file (`content_base64`, `<= 10 MB`) to PostgreSQL | `training.manage` |
| `GET` | `/api/learning/materials/{material_id}/download` | Stream authenticated file bytes with `Content-Disposition` | Authenticated Org User (RLS enforced) |
| `DELETE` | `/api/learning/materials/{material_id}` | Delete uploaded study material | `training.manage` |
| `GET` | `/api/learning/assessments` | List org assessments (`is_universal`, `target_competency_key`, question count) | `assessment.view` |
| `POST` | `/api/learning/assessments` | Author Universal Diagnostic or Certification Exam with mixed `mcq`/`multi_select`/`typing` questions | `assessment.manage` |
| `POST` | `/api/learning/assessments/{assessment_id}/assign` | Assign assessment to selected employee UUIDs | `assessment.assign` |
| `POST` | `/api/learning/assessments/{assessment_id}/assign-all` | Assign assessment to all currently active employees | `assessment.assign` |
| `DELETE` | `/api/learning/assessments/{assessment_id}` | Delete assessment inside organization | `assessment.manage` |
| `GET` | `/api/learning/modules` | List org training courses + attached materials | `training.view` |
| `POST` | `/api/learning/modules` | Create multi-lesson course (`video` + `reading` lessons, `quiz_questions`, `material_ids`, `assign_to_all_employees`) | `training.manage` |
| `POST` | `/api/learning/modules/{module_id}/assign` | Assign course to selected employee UUIDs | `training.assign` |
| `POST` | `/api/learning/modules/{module_id}/assign-all` | Assign course to all active employees | `training.assign` |
| `DELETE` | `/api/learning/modules/{module_id}` | Delete course inside organization | `training.manage` |
| `POST` | `/api/learning/seed-curriculum` | Idempotently sync 8 starter AI courses + Universal Baseline + 7 Cert Exams | `assessment.manage` & `training.manage` |
| `GET` | `/api/learning/my-assessments` | List employee's assigned tests, questions (without answer keys), and latest attempt scores | Employee |
| `POST` | `/api/learning/assessments/{assessment_id}/start` | Start or retake an assigned assessment (`attempt_number` incremented) | Employee |
| `POST` | `/api/learning/attempts/{attempt_id}/submit` | Deterministically grade submission, invoke **Groq LLM gap diagnosis + fallback**, auto-enroll gap courses/exams, save snapshot, return full review | Employee |
| `GET` | `/api/learning/attempts/{attempt_id}/review` | Retrieve question-by-question review, rubric feedback, certificate ID (`VLM-...`), and AI gap analysis | Employee |
| `GET` | `/api/learning/my-modules` | Retrieve assigned courses with lessons, attached downloadable materials, and mastery quiz schema | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/start` | Mark course `IN_PROGRESS` | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/lessons/{lesson_id}/complete` | Complete individual lesson, award `+15 XP`, update progress bar | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/quiz` | Grade course mastery quiz (`mcq`/`multi_select`/`typing`); `>= 60%` marks course `COMPLETED`, awards course XP & badges | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/complete` | Direct completion endpoint updating progress & resolving recommendations | Employee |
| `POST` | `/api/learning/games/record` | Record 2-minute Skill Arena practice drill accuracy and award XP | Employee |
| `GET` | `/api/learning/leaderboard` | Ranked XP & competency leaderboard (**strictly filtered to `role = EMPLOYEE`**) | Authenticated Org User |
| `PATCH` | `/api/learning/recommendations/{recommendation_id}` | Update recommendation status (`ACTIVE`, `COMPLETED`, `DISMISSED`) | Employee |

### 6.2.5 Analytics & Audit Modules (`/api/analytics`, `/api/audit-logs`)
| Method | Endpoint | Purpose | Required Role / Permission |
|---|---|---|---|
| `GET` | `/api/analytics/employee/me` | Complete learner readiness metrics, competencies, `latest_ai_analysis`, recommendations, XP/badges & history | Authenticated User |
| `GET` | `/api/analytics/organization` | Org readiness averages, competency distribution, dynamic skill gaps, department comparisons, training effectiveness | `reports.view` |
| `GET` | `/api/analytics/executive` | Executive scorecard (workforce readiness, assessed coverage, training ROI pre/post delta, top & at-risk departments) | `reports.executive` / `reports.view` |
| `GET` | `/api/analytics/employees/{user_id}` | Admin drill-down analytics for any single employee | `reports.view` + `employee.view` |
| `GET` | `/api/analytics/activity` | Filterable employee learning activity feed | `reports.view` |
| `GET` | `/api/analytics/export` | Formula-sanitized CSV download (individual or department-aggregate) + audit log entry | `reports.export` |
| `GET` | `/api/analytics/platform` | Aggregate Superadmin platform readiness & adoption report | `SUPERADMIN` |
| `GET` | `/api/audit-logs` | Paginated audit trail scoped to tenant (or global for Superadmin) | `SUPERADMIN` / Org Admin |


---

# 7. Features of the System

## 7.1 Employee Learning Portal

| Feature | Detailed Capability |
|---|---|
| **Flow-Ordered Workspace (`EmployeeShell`)** | Clean navigation ordered by learner progression: `Overview` â†’ `Baseline & Exams` â†’ `Video Courses` â†’ `Certificates` â†’ `Skill Arena` â†’ `Team Leaderboard` â†’ `Profile & Settings`. |
| **Smart Next-Step Banner** | Dynamically detects pending **Universal Entry Tests**, active skill gaps (`< 80%`), or mastery completion and surfaces one clear next action on login. |
| **Groq AI Skill-Gap & Study Plan Card** | Displays plain-English diagnostic coaching (`overall_summary`), priority gap badges (`HIGH` / `MEDIUM`), specific `gap_reason` referencing missed prompts, and 1-click links to recommended courses and certification exams. |
| **Interactive Exam Runner (`mcq`, `multi_select`, `typing`)** | Question navigator, progress indicator, multi-option checks, and live writing editor with snippet cards. Detailed rubric review reveals matched criteria, missing criteria, forbidden patterns, and model answers. |
| **5-Step Video & File Course Studio** | Guides learners through (1) YouTube/MP4 Video Briefing, (2) Reading Guide & Downloadable Study Files (`PDF`, `DOCX`, `PPTX`, `TXT`, `CSV`), (3) Examples & Case Study Lab, (4) Action Checklist & Copyable Template, and (5) Practical Skill Mastery Test (`60%+` pass). |
| **Printable Certificates & Badge Vault** | Passing any certification exam at `>= 80%` unlocks an official printable certificate (`VLM-...` ID, recipient, org name, score, date) plus Bronze/Silver/Gold/Platinum achievement badges. |
| **Skill Arena Practice Drills** | Six interactive 2-minute workplace challenges awarding up to `+25 XP` and daily streaks without distorting official `velmiq_score` averages. |
| **Unified Profile & Settings** | Single responsive page combining account details, organization metadata, and password update with zero wasted viewport whitespace. |

## 7.2 Organization Admin & Sub-Admin LMS Studio

| Feature | Detailed Capability |
|---|---|
| **1. Skills & Subjects Catalog** | Add custom competencies in any domain (`ENGINEERING`, `CLOUD`, `SECURITY`, `DATA`, `SALES`, `LEADERSHIP`, `GENERAL`) or manage alongside the 8 starter AI skills; custom skills propagate automatically to courses, tests, AI prompts, and analytics CSVs. |
| **2. Multi-Lesson Course & File Studio** | Upload study files directly into PostgreSQL, combine YouTube/MP4 video lessons and rich text reading lessons, build mixed `mcq`/`multi_select`/`typing` quizzes, and auto-assign to all employees on publish. |
| **3. Universal Test & Certification Exam Builder** | Create **Universal Entry Tests** (`is_universal = true`) assigned to every employee for holistic Groq AI gap detection, OR single-skill **Certification Exams** (`target_competency_key`, configurable pass threshold `80%`). |
| **4. Bulk Assignment & Starter Sync** | 1-click **Assign All** or targeted employee assignment per course/exam, plus 1-click seeding/refreshing of Velmiq's 8 starter AI courses and 8 assessments (76 challenges). |
| **Tenant IAM, Departments & Sub-Admin RBAC** | Invite employees and Sub-Admins via tokenized emails, organize teams by department, activate/deactivate accounts, and configure 25 granular permissions with real-time audit logging. |
| **Organization & Executive Analytics** | Track department benchmarks, pre- vs. post-training score improvement deltas, top skill gaps across custom and starter subjects, individual employee drill-downs, and CSV exports. |

## 7.3 Superadmin Features

| Feature | Detailed Capability |
|---|---|
| **Tenant Provisioning & Auto-Seeding** | Create organizations (`POST /api/superadmin/organizations`) which immediately invites the initial Organization Admin and seeds the 8-competency starter catalog. |
| **Organization Lifecycle Oversight** | Suspend, activate, or deactivate organizations cleanly; review cross-tenant summary metrics (`organizations`, active learners, total assessments). |
| **Platform Audit & Safeguarded Reset** | Inspect platform-wide security logs (`audit_logs`) or trigger an emergency reset gated behind password re-verification + explicit confirmation phrase (`DELETE ALL PLATFORM DATA`). |

## 7.4 Shared Platform Security & Architectural Features

- **Public Interactive Landing Page (`/`):** High-contrast light editorial page with a bespoke geometric SVG `VelmiqLogo`, live interactive `HeroWorkbench`, runnable `DiagnosticSimulatorSection`, competency matrix, and role portal showcase.
- **PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`):** Database-enforced multi-tenant isolation bound per transaction.
- **First-Party Session Cookies & CSRF Defense:** `HttpOnly` HMAC-hashed cookies + double-submit `X-CSRF-Token` headers proxied cleanly across Cloudflare Pages.
- **Rate Limiting & Anti-Enumeration:** Login, forgot-password, and invitation endpoints apply sliding-window rate limits and uniform non-enumerating messages.


---

# 8. Users of the System

Velmiq enforces a strict four-tier organizational hierarchy modeled in the `roles`, `permissions`, `users`, and `user_permissions` tables and guarded on every API request in `backend/app/permissions/rbac.py`.

## 8.1 System Roles Overview

| Role Constant | Tenant Scope | Primary Responsibilities | Entry Workspace |
|---|---|---|---|
| **`SUPERADMIN`** | Global (`organization_id IS NULL`) | Creates, edits, suspends, activates, and audits tenant organizations; reviews cross-platform metrics; performs multi-factor platform reset. Cannot masquerade inside tenant employee learning routes without a tenant user account. | `/superadmin` |
| **`ORGANIZATION_ADMIN`** | Single Organization (`organization_id`) | Full tenant owner: manages departments, invites Employees & Sub Admins, delegates 24 granular permissions, authors custom skills/courses/files/tests in LMS Studio, tracks analytics, exports CSVs, and views tenant audit logs. | `/org` |
| **`SUB_ADMIN`** | Single Organization (`organization_id`) | Delegated manager/L&D lead whose accessible sidebar items, frontend routes (`ProtectedRoute`), and API endpoints are dynamically determined by their granted rows in `user_permissions`. | `/subadmin` |
| **`EMPLOYEE`** | Single Organization (`organization_id`) | Learner end-user: activates email invite, takes Universal Diagnostics and Certification Exams, completes courses & downloadable study materials, earns `80%+` certificates & XP badges, competes on the employee-only leaderboard. | `/employee` |

---

## 8.2 Granular RBAC Permission Catalog (24 Permissions Across 7 Groups)

| Group | Permission Key | Description |
|---|---|---|
| **EMPLOYEE** | `employee.view` | View organization employee directory & profiles |
| **EMPLOYEE** | `employee.create` | Invite new employee accounts |
| **EMPLOYEE** | `employee.update` | Edit employee department, designation & metadata |
| **EMPLOYEE** | `employee.activate` | Reactivate deactivated employee accounts |
| **EMPLOYEE** | `employee.deactivate` | Suspend/deactivate employee accounts |
| **SUB_ADMIN** | `subadmin.view` | View Sub-Admin directory and assigned permissions |
| **SUB_ADMIN** | `subadmin.create` | Create new delegated Sub-Admin accounts |
| **SUB_ADMIN** | `subadmin.update` | Modify Sub-Admin profiles and delegated permissions |
| **SUB_ADMIN** | `subadmin.deactivate` | Deactivate Sub-Admin accounts |
| **DEPARTMENT** | `department.view` | View organization departments |
| **DEPARTMENT** | `department.create` | Create new departments |
| **DEPARTMENT** | `department.update` | Update department details |
| **DEPARTMENT** | `department.delete` | Delete unused departments |
| **REPORTS** | `reports.view` | View Organization Intelligence & activity feeds |
| **REPORTS** | `reports.export` | Download CSV analytics reports |
| **REPORTS** | `reports.executive` | View Executive Readiness & ROI scorecards |
| **ASSESSMENT** | `assessment.view` | View org diagnostics & certification exams |
| **ASSESSMENT** | `assessment.assign` | Assign assessments to individual or all employees |
| **ASSESSMENT** | `assessment.manage` | Create/delete skills, universal tests & certification exams |
| **TRAINING** | `training.view` | View org courses and study materials |
| **TRAINING** | `training.assign` | Assign courses to individual or all employees |
| **TRAINING** | `training.manage` | Create/delete skills, upload files & author courses |
| **ORGANIZATION** | `organization.view` | View organization profile details |
| **ORGANIZATION** | `organization.update` | Update permitted organization profile settings |

---

## 8.3 Role Action & Anti-Escalation Matrix

| System Capability | Superadmin | Organization Admin | Sub Admin | Employee |
|---|---|---|---|---|
| Provision / Suspend Organizations | Yes | No | No | No |
| Platform Reset (`DELETE ALL PLATFORM DATA`) | Yes | No | No | No |
| Manage Org Profile & Departments | No | Yes | Only if `department.*` / `organization.*` granted | No |
| Invite Employees & Sub Admins | Org Admin only (initial) | Yes | Only if `employee.create` / `subadmin.create` granted | No |
| Modify Own Permissions or Elevate to Org Admin | N/A | N/A | **Explicitly Blocked (Anti-Escalation)** | No |
| Author Skills, Courses, Files & Universal Tests | No | Yes | Only if `training.manage` / `assessment.manage` granted | No |
| View Executive ROI & CSV Export | Platform summary only | Yes | Only if `reports.executive` / `reports.export` granted | No |
| Take Tests, Courses, Earn Certificates & Arena XP | No | No | No | Yes |
| Appear on Team Leaderboard | Excluded | Excluded | Excluded | **Yes (Employees Only)** |

### Built-In Anti-Escalation Safeguards
In `backend/app/permissions/rbac.py` and `user_service.py`:
- A `SUB_ADMIN` holding `subadmin.update` **cannot modify their own** permission set (`403 Forbidden`).
- A `SUB_ADMIN` **cannot grant a permission they do not themselves hold**.
- No tenant user can self-assign `ORGANIZATION_ADMIN` or cross tenant boundaries (`organization_id` immutable and verified against PostgreSQL RLS).


---

# 9. Architecture Diagram

## 9.1 End-to-End Platform Architecture

Velmiq separates presentation, edge proxy routing, application/AI orchestration, and multi-tenant relational persistence cleanly across four layers.

![Velmiq Closed-Loop Workflow](../diagram/01_velmiq_workflow_overview.jpg)  
*Figure 9.1: Velmiq Closed-Loop Assessment, Groq Gap Detection, Course Remediation, and Certification Flow.*

![Velmiq Layered Production Architecture](../diagram/02_velmiq_architecture.png)  
*Figure 9.2: Velmiq Layered Production System Architecture & Same-Origin Proxy Flow.*

```mermaid
flowchart TB
  subgraph Client["1. Client Layer (Browser / Mobile Web)"]
    UI["React 18.3 + Vite 6 + Tailwind CSS 3.4 SPA<br/>(Public Landing, Superadmin, Org Admin, Sub-Admin, Employee Portals)<br/>Axios (withCredentials: true + X-CSRF-Token Interceptor)"]
  end

  subgraph Edge["2. Edge Delivery & Same-Origin Cookie Proxy (Cloudflare Pages)"]
    CF_Static["Static CDN Assets (valmiq.pages.dev)"]
    CF_Proxy["Pages Function Proxy: functions/api/[[path]].js<br/>Proxies /api/* -> Render Backend & Strips Cookie Domain<br/>for First-Party HttpOnly Session + CSRF Cookies"]
  end

  subgraph API["3. Application & AI Orchestration Layer (Render Docker â€¢ FastAPI)"]
    Routers["10 FastAPI Routers (/api/auth, /superadmin, /organization,<br/>/departments, /users, /subadmins, /learning, /analytics, /audit-logs)"]
    Guards["Security & RBAC Guards<br/>(Argon2id Verify, HMAC Session Lookup, CSRF Check,<br/>Anti-Escalation RBAC, Sliding-Window Rate Limiter)"]
    Grading["Deterministic Rubric Grading Engine<br/>(mcq, multi_select, typing rubric_groups & forbidden_patterns)"]
    Groq["Hybrid Skill-Gap Engine (groq_service.py)<br/>Calls Groq API (llama-3.3-70b-versatile)<br/>+ Validates Course/Exam IDs + Deterministic Fallback"]
    Mailer["Email Service (Brevo HTTPS API -> Resend -> SMTP Fallback)"]
  end

  subgraph Data["4. Database & Tenant Isolation Layer (PostgreSQL 16+)"]
    RLS["Transaction-Scoped Tenant Context<br/>SET LOCAL app.current_organization_id = '<org_uuid>'<br/>Non-superuser role: velmiq_app"]
    DB[("25 Relational Tables (ENABLE + FORCE RLS)<br/>IAM, Custom Skills, Study File BLOBs,<br/>Universal Tests, Courses, Snapshots, Audit Logs")]
  end

  UI -->|"HTTPS SPA Load"| CF_Static
  UI -->|"Same-Origin /api/* JSON & BLOB Requests"| CF_Proxy
  CF_Proxy -->|"Server-to-Server HTTPS"| Routers
  Routers --> Guards
  Guards --> Grading
  Grading --> Groq
  Guards --> Mailer
  Guards --> RLS
  Groq --> DB
  RLS --> DB
```
*Figure 9.2: Velmiq Layered Production System Architecture.*

---

## 9.2 Core Component Responsibilities

1. **Same-Origin Cookie Proxy (`frontend/functions/api/[[path]].js`):** Browsers increasingly block cross-site third-party cookies across separate `pages.dev` and `onrender.com` origins. By routing `/api/*` through a Cloudflare Pages edge function to `BACKEND_URL` and stripping `Domain=` from `Set-Cookie` headers, `HttpOnly` session cookies and CSRF tokens remain first-party without weakening CORS or falling back to `localStorage` JWTs.
2. **Transaction-Scoped PostgreSQL Row-Level Security (`backend/app/core/database.py`):** Every authenticated tenant request sets `app.current_organization_id` and `app.current_user_role` for the active database transaction via PostgreSQL `SET LOCAL`. Combined with `ENABLE` + `FORCE ROW LEVEL SECURITY` on all tenant tables and the non-superuser `velmiq_app` role, cross-organization data leaks are blocked inside PostgreSQL itself.
3. **Hybrid Assessment Pipeline (`learning_service.py` + `groq_service.py`):** Grading fairness (`mcq`, `multi_select`, `typing` rubrics, `80%+` pass gate) is 100% deterministic. Once scores and missed prompts are computed, **Groq (`llama-3.3-70b-versatile`)** generates personalized coaching explanations and course/exam recommendations strictly validated against real active DB IDs, with an automatic deterministic fallback if offline.
4. **Durable PostgreSQL File Vault (`learning_materials`):** Uploaded study PDFs, slide decks, and reading sheets are stored as `LargeBinary` inside PostgreSQL (`content_bytes`), surviving ephemeral container restarts on Render while still protected by org-level RLS and cookie authentication on `/api/learning/materials/{id}/download`.

---

## 9.3 Architectural Decision Matrix

| Architecture Decision | Chosen Approach | Trade-Off & Rationale |
|---|---|---|
| **Session Management** | Server-side `HttpOnly` HMAC cookies (`user_sessions`) + CSRF token | Enables instant session revocation, logout, and password-reset invalidation unlike stateless localStorage JWTs; requires same-origin edge proxy in split hosting. |
| **Tenant Isolation** | PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` | Stronger than application-only `WHERE` filtering; requires running application under non-superuser PostgreSQL role (`velmiq_app`). |
| **Grading vs. AI Coaching** | Deterministic rubric grading + Groq LLM study coaching | Eliminates LLM scoring bias or hallucinated grades while still providing natural-language diagnosis across arbitrary custom domains. |
| **Study Material Persistence** | Base64 JSON upload â†’ PostgreSQL `LargeBinary` (`<= 10 MB`) | Zero external S3/Cloudinary dependency and zero ephemeral disk loss on Render; bounded to 10 MB per document to preserve DB efficiency. |
| **Admin Leaderboard Exclusion** | Server query explicitly restricts leaderboard to `UserRole.EMPLOYEE` | Keeps competitive XP meaningful and prevents admin operational tests from skewing learner rankings. |


---

# 10. UML Diagrams

This chapter documents the behavioral and structural UML models of **Velmiq**: **Use Case Diagrams**, **Domain Class Diagram**, **Sequence Diagrams**, and **Activity Diagrams**. Both high-resolution visual diagram exports (`images/*.png`) and live updated Mermaid specifications covering the 25-table LMS + Groq architecture are included.

---

## 10.1 Use Case Diagram

![Velmiq Use Case Diagram](../diagram/03_velmiq_uml_usecase.png)  
*Figure 10.1: System-Wide Actors and Primary Use Cases.*

### Complete Role-Based Use Case Specification
```mermaid
flowchart LR
  SA["Superadmin"]
  OA["Organization Admin"]
  SUB["Sub Admin (Delegated RBAC)"]
  EMP["Employee"]

  subgraph Velmiq["Velmiq Multi-Tenant LMS & Assessment Platform"]
    UC1(["Provision / Suspend Organizations"])
    UC2(["Platform Audit & Safeguarded Reset"])
    UC3(["Manage Departments & Employee Invites"])
    UC4(["Delegate 24 Granular RBAC Permissions"])
    UC5(["Author Custom Skills & Upload Study Files"])
    UC6(["Create Courses, Universal Tests & Cert Exams"])
    UC7(["View Org / Executive Analytics & Export CSV"])
    UC8(["Activate Account via Email Token"])
    UC9(["Take Universal Diagnostic & Cert Exams"])
    UC10(["Receive Groq AI Gap Plan & Auto-Enrollments"])
    UC11(["Study Videos, Files & Pass Course Mastery Test"])
    UC12(["Download 80%+ Certificate & Play Skill Arena"])
  end

  SA --> UC1
  SA --> UC2
  OA --> UC3
  OA --> UC4
  OA --> UC5
  OA --> UC6
  OA --> UC7
  SUB -.->|"per granted permission"| UC3
  SUB -.->|"per granted permission"| UC5
  SUB -.->|"per granted permission"| UC6
  SUB -.->|"per granted permission"| UC7
  EMP --> UC8
  EMP --> UC9
  EMP --> UC10
  EMP --> UC11
  EMP --> UC12
```
*Figure 10.2: Updated Use Case Diagram Including Dynamic LMS Studio & Groq Skill-Gap Coaching.*

---

## 10.2 Class Diagram (Core Domain Model)

![Velmiq Domain Class Diagram](../diagram/04_velmiq_uml_class.png)  
*Figure 10.3: Core Velmiq Domain Class Architecture.*

```mermaid
classDiagram
  class Organization {
    +UUID id
    +String name
    +String organization_code
    +String official_email
    +String status
  }
  class User {
    +UUID id
    +UUID organization_id
    +String full_name
    +String email
    +String employee_id
    +String role
    +String status
    +Boolean is_verified
  }
  class OrganizationCompetency {
    +UUID id
    +UUID organization_id
    +String key
    +String label
    +String category
  }
  class LearningMaterial {
    +UUID id
    +UUID organization_id
    +UUID module_id
    +String title
    +String file_name
    +Integer size_bytes
    +Bytes content_bytes
  }
  class TrainingModule {
    +UUID id
    +UUID organization_id
    +String title
    +String competency_key
    +JSON lessons_json
    +JSON quiz_json
    +Integer xp_reward
  }
  class Assessment {
    +UUID id
    +UUID organization_id
    +String title
    +Float passing_score
    +Boolean is_universal
    +String target_competency_key
  }
  class AssessmentAttempt {
    +UUID id
    +UUID assessment_id
    +UUID user_id
    +Float total_score
    +JSON competency_scores_json
    +JSON ai_analysis_json
  }
  class LearningRecommendation {
    +UUID id
    +UUID user_id
    +String competency_key
    +UUID recommended_module_id
    +UUID recommended_assessment_id
    +String ai_provider
    +String priority
  }
  class EmployeeSkillSnapshot {
    +UUID id
    +UUID user_id
    +Float velmiq_score
    +JSON competency_scores_json
    +Integer assessment_count
  }

  Organization "1" --> "*" User : owns
  Organization "1" --> "*" OrganizationCompetency : defines
  Organization "1" --> "*" Assessment : hosts
  Organization "1" --> "*" TrainingModule : hosts
  TrainingModule "1" --> "*" LearningMaterial : attaches
  Assessment "1" --> "*" AssessmentAttempt : records
  User "1" --> "*" AssessmentAttempt : submits
  User "1" --> "*" LearningRecommendation : receives
  User "1" --> "*" EmployeeSkillSnapshot : tracks
  LearningRecommendation "*" --> "0..1" TrainingModule : suggests
  LearningRecommendation "*" --> "0..1" Assessment : targets
```
*Figure 10.4: Extended Domain Class Diagram Covering Custom Skills, Files, Universal Tests & Groq Recommendations.*

---

## 10.3 Sequence Diagrams

![Velmiq Assessment and Gap Flow Sequence Diagram](../diagram/05_velmiq_uml_sequence.png)  
*Figure 10.5: Assessment, Grading, and Course Assignment Sequence.*

### Sequence 10.3.1 â€” Authentication & First-Party Cookie Session Setup
```mermaid
sequenceDiagram
  actor User
  participant SPA as React SPA
  participant Proxy as Cloudflare /api Proxy
  participant API as FastAPI Auth Router
  participant DB as PostgreSQL (users, user_sessions)

  User->>SPA: Enter email/employee_id & password
  SPA->>Proxy: POST /api/auth/login
  Proxy->>API: Forward HTTPS request + client IP
  API->>DB: Lookup user & verify Argon2id password hash
  DB-->>API: Valid active user + org metadata
  API->>DB: Insert user_sessions (HMAC token & CSRF hashes)
  API-->>Proxy: 200 OK + Set-Cookie (velmiq_session, velmiq_csrf)
  Proxy-->>SPA: Strip Domain= from Set-Cookie (first-party)
  SPA-->>User: Redirect by role (/employee, /org, /subadmin, /superadmin)
```

### Sequence 10.3.2 â€” Universal Assessment Submission, Groq AI Analysis & Auto-Enrollment
```mermaid
sequenceDiagram
  actor Emp as Employee
  participant UI as EmployeeAssessmentsPage
  participant API as FastAPI (/attempts/{id}/submit)
  participant Rubric as Deterministic Rubric Engine
  participant Groq as Groq API (llama-3.3-70b-versatile)
  participant DB as PostgreSQL (Force RLS)

  Emp->>UI: Submit Universal Entry Diagnostic answers
  UI->>API: POST /api/learning/attempts/{id}/submit + X-CSRF-Token
  API->>Rubric: Grade mcq, multi_select & typing rubric_groups
  Rubric-->>API: Exact per-question & per-competency % scores
  API->>DB: Save AssessmentResponse + EmployeeSkillSnapshot
  API->>Groq: Send scores, missed prompts & org courses/exams JSON
  alt Groq Available (GROQ_API_KEY set)
    Groq-->>API: Strict JSON gap diagnosis & recommended IDs
  else Key Unset or Timeout/Error
    API->>API: Run _deterministic_gap_analysis fallback
  end
  API->>DB: Validate IDs, save ai_analysis_json, auto-enroll ModuleAssignment & AssessmentAssignment
  API-->>UI: 200 OK (full review + AI gap plan + course/exam links)
  UI-->>Emp: Display "Analyzed by Velmiq AI Coach (Groq)" + Open Course buttons
```

---

## 10.4 Activity Diagrams

![Velmiq Learner Activity Diagram](../diagram/06_velmiq_uml_activity.png)  
*Figure 10.6: End-to-End Learner Assessment-to-Certification Activity Flow.*

### Activity 10.4.1 â€” Org Admin Custom LMS Authoring Workflow
```mermaid
flowchart TD
  Start([Org Admin Opens LMS Studio]) --> Tab1[Tab 1: Add Custom Skill e.g. Cloud Security]
  Tab1 --> Tab2[Tab 2: Upload Study Files PDF/TXT/Doc to PostgreSQL]
  Tab2 --> Lessons[Add YouTube/MP4 Videos, Reading Guides & Mastery Quiz]
  Lessons --> SaveMod[Publish Course with Optional Assign All]
  SaveMod --> Tab3{Choose Assessment Type}
  Tab3 -->|Universal Entry Test| Univ[Toggle is_universal=True + Mixed Skill Questions]
  Tab3 -->|Certification Exam| Cert[Set target_competency_key & 80% Pass Gate]
  Univ --> Assign[Auto-Assign to All Active & New Employees]
  Cert --> Assign
  Assign --> Stop([Curriculum Live in Employee Portal])
```

### Activity 10.4.2 â€” Employee Diagnose â†’ Remediate â†’ Certify Lifecycle
```mermaid
flowchart TD
  Start([Employee Activates Account]) --> Dash[Overview Banner Highlights Pending Universal Test]
  Dash --> Take[Complete Mixed mcq / multi_select / typing Test]
  Take --> Eval[Deterministic Grading + Groq AI Skill-Gap Report]
  Eval --> Check{Any Skill Score < 80%?}
  Check -->|Yes| Enroll[Auto-Enrolled in Priority Gap Courses + Cert Exams]
  Enroll --> Study[Watch Video, Read Notes, Download Study PDF, Pass Mastery Quiz >=60%]
  Study --> Exam[Take Matching Certification Exam]
  Check -->|No| Exam
  Exam --> PassGate{Exam Score >= 80%?}
  PassGate -->|Yes| Unlock([Unlock Printable Certificate VLM-... & Gold Badge])
  PassGate -->|No| Retry[Review Rubric Feedback & Retake Exam]
  Retry --> Exam
```


---

# 11. Database Design

## 11.1 Storage Architecture & Row-Level Security (RLS)

Velmiq uses **PostgreSQL (`16+`)** managed via **SQLAlchemy 2.0** and **Alembic** migrations (`0001` through `0007`), comprising **25 normalized relational tables**. Unlike document-only or application-filtered databases, Velmiq enforces strict multi-tenant data isolation directly in PostgreSQL:

1. **Tenant Key:** Every organization-scoped table carries a non-null `organization_id` foreign key referencing `organizations.id` (`ON DELETE CASCADE`).
2. **`ENABLE` + `FORCE ROW LEVEL SECURITY`:** Migrations `0004` and `0007` activate `FORCE ROW LEVEL SECURITY` on tenant tables so even table owners cannot accidentally bypass isolation when queries run under the non-superuser application role **`velmiq_app`**.
3. **Per-Transaction Binding:** At the start of authenticated requests (`backend/app/core/database.py`), PostgreSQL executes `SET LOCAL app.current_organization_id = '<uuid>'`, restricting every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` strictly to rows owned by that organization.

![Velmiq 25-Table Relational ER Schema](../diagram/07_velmiq_er_diagram.png)  
*Figure 11.1: Complete 25-Table Velmiq PostgreSQL Relational Schema & Force RLS Architecture.*

```mermaid
erDiagram
  organizations ||--o{ departments : has
  organizations ||--o{ users : employs
  organizations ||--o{ organization_competencies : defines
  organizations ||--o{ assessments : owns
  organizations ||--o{ training_modules : owns
  organizations ||--o{ learning_materials : stores
  organizations ||--o{ audit_logs : logs

  roles ||--o{ users : assigns
  users ||--o{ user_permissions : holds
  permissions ||--o{ user_permissions : referenced_by
  users ||--o{ user_sessions : authenticates
  users ||--o{ invitation_tokens : invited_via
  users ||--o{ password_reset_tokens : resets_via

  training_modules ||--o{ learning_materials : attaches
  training_modules ||--o{ module_assignments : assigned_via
  users ||--o{ module_assignments : completes

  assessments ||--o{ assessment_questions : contains
  assessments ||--o{ assessment_assignments : assigned_via
  assessments ||--o{ assessment_attempts : attempts
  assessment_attempts ||--o{ assessment_responses : records
  assessment_attempts ||--o| employee_skill_snapshots : snapshots

  users ||--o{ game_attempts : plays
  users ||--|| employee_gamification_profiles : tracks_xp
  users ||--o{ employee_badges : unlocks
  users ||--o{ learning_recommendations : receives
  users ||--o{ employee_activities : timeline
```
*Figure 11.1: Complete 25-Table Velmiq Entity-Relationship Model.*

---

## 11.2 Complete Data Dictionary (25 Relational Tables)

### A. Identity, Tenant & RBAC Tables (8 Tables)

#### 1. `organizations`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID / CHAR(32) | PK, Not Null | Unique tenant identifier |
| `name` | VARCHAR(255) | Not Null | Organization display name |
| `organization_code` | VARCHAR(64) | Unique, Not Null | Short tenant identifier code (e.g., `INFOP`, `APEX`) |
| `official_email` | VARCHAR(255) | Not Null | Official organization email |
| `contact_number` | VARCHAR(50) | Nullable | Optional phone contact |
| `address` | TEXT | Nullable | Optional office address |
| `status` | VARCHAR(32) | Not Null | `ACTIVE`, `SUSPENDED`, or `INACTIVE` |
| `created_at` | DATETIME | Not Null | Creation timestamp (UTC) |
| `updated_at` | DATETIME | Not Null | Last modification timestamp (UTC) |

#### 2. `departments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Unique department ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Tenant foreign key |
| `name` | VARCHAR(150) | Not Null | Department name (unique within org) |
| `description` | TEXT | Nullable | Department summary |
| `is_active` | BOOLEAN | Not Null | Active flag |
| `created_at`, `updated_at` | DATETIME | Not Null | Audit timestamps |

#### 3. `roles`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Role ID |
| `name` | VARCHAR(50) | Unique, Not Null | `SUPERADMIN`, `ORGANIZATION_ADMIN`, `SUB_ADMIN`, `EMPLOYEE` |
| `description` | VARCHAR(255) | Not Null | Role purpose summary |
| `is_system` | BOOLEAN | Not Null | Built-in role protection flag |
| `created_at` | DATETIME | Not Null | Creation timestamp |

#### 4. `permissions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Permission ID |
| `permission_name` | VARCHAR(100) | Unique, Not Null | Canonical key (e.g., `assessment.manage`, `reports.executive`) |
| `permission_group` | VARCHAR(50) | Not Null | `EMPLOYEE`, `SUB_ADMIN`, `DEPARTMENT`, `REPORTS`, `ASSESSMENT`, `TRAINING`, `ORGANIZATION` |
| `description` | VARCHAR(255) | Not Null | Human-readable privilege description |
| `created_at` | DATETIME | Not Null | Creation timestamp |

#### 5. `users`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Unique user identifier |
| `organization_id` | UUID | FK (`organizations.id`), Nullable | Null exclusively for `SUPERADMIN`; required for tenant users |
| `full_name` | VARCHAR(255) | Not Null | Full display name |
| `email` | VARCHAR(255) | Not Null | Login email address |
| `employee_id` | VARCHAR(100) | Nullable | Organization employee code |
| `password_hash` | VARCHAR(255) | Nullable | Argon2id password digest (null until invite accepted) |
| `role` | VARCHAR(50) | FK (`roles.name`), Not Null | Assigned role tier |
| `department_id` | UUID | FK (`departments.id`), Nullable | Assigned department |
| `designation` | VARCHAR(150) | Nullable | Job title / designation |
| `status` | VARCHAR(32) | Not Null | `PENDING_ACTIVATION`, `ACTIVE`, or `INACTIVE` |
| `is_verified` | BOOLEAN | Not Null | Activation verification flag |
| `created_by` | UUID | FK (`users.id`), Nullable | Inviting administrator ID |
| `created_at`, `updated_at` | DATETIME | Not Null | Account lifecycle timestamps |

#### 6. `user_permissions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Assignment ID |
| `user_id` | UUID | FK (`users.id`), Not Null | Target Sub-Admin ID |
| `permission_id` | UUID | FK (`permissions.id`), Not Null | Granted permission ID |
| `granted_by` | UUID | FK (`users.id`), Nullable | Admin who delegated permission |
| `created_at` | DATETIME | Not Null | Timestamp |

#### 7. `user_sessions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Session ID |
| `session_token_hash` | VARCHAR(255) | Unique, Not Null | HMAC-SHA256 digest of `HttpOnly` session cookie |
| `csrf_token_hash` | VARCHAR(255) | Not Null | HMAC-SHA256 digest of companion CSRF cookie |
| `user_id` | UUID | FK (`users.id`), Not Null | Authenticated user |
| `organization_id` | UUID | FK (`organizations.id`), Nullable | Bound tenant ID |
| `ip_address`, `user_agent` | VARCHAR | Nullable | Client metadata for audit context |
| `remember_me` | BOOLEAN | Not Null | Extended expiry preference |
| `expires_at`, `revoked_at`, `created_at`, `last_seen_at` | DATETIME | Mixed | Session lifecycle controls |

#### 8. `audit_logs`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Log entry ID |
| `organization_id` | UUID | FK (`organizations.id`), Nullable | Tenant scope (null for platform actions) |
| `actor_user_id` | UUID | FK (`users.id`), Nullable | Acting user ID |
| `action` | VARCHAR(100) | Not Null | Event code (e.g., `ANALYTICS_REPORT_EXPORTED`, `CURRICULUM_SEEDED`) |
| `target_type`, `target_id` | VARCHAR(100) | Required / Nullable | Target entity metadata |
| `description` | TEXT | Not Null | Event summary |
| `metadata` | JSON | Nullable | Structured event context |
| `timestamp` | DATETIME | Not Null | Immutable event time |

### B. Onboarding & Recovery Token Tables (2 Tables)

#### 9. `invitation_tokens`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Invitation ID |
| `organization_id`, `user_id`, `created_by` | UUID | FKs | Tenant, target user, and sender admin |
| `token_hash` | VARCHAR(255) | Unique, Not Null | SHA-256/HMAC token hash |
| `expires_at` | DATETIME | Not Null | Expiration timestamp |
| `used_at` | DATETIME | Nullable | Timestamp when activated |
| `revoked` | BOOLEAN | Not Null | Single-use invalidation flag |
| `delivery_status`, `delivery_error` | VARCHAR(32) / TEXT | Mixed | Email provider status (`SENT` / `FAILED`) & diagnostics |
| `created_at` | DATETIME | Not Null | Creation time |

#### 10. `password_reset_tokens`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Reset token ID |
| `organization_id`, `user_id` | UUID | FKs | Tenant and user reference |
| `token_hash` | VARCHAR(255) | Unique, Not Null | Hashed single-use token |
| `expires_at`, `used_at`, `revoked`, `created_at` | DATETIME / BOOLEAN | Mixed | Expiry and single-use revocation |

### C. Custom Skills, Study Files, Assessments & Courses (9 Tables)

#### 11. `organization_competencies`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Custom competency ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Owning tenant (RLS) |
| `key` | VARCHAR(64) | Not Null | Normalized slug key (e.g., `cloud_security`) |
| `label` | VARCHAR(150) | Not Null | Human-readable skill name |
| `description` | TEXT | Nullable | Mastery criteria |
| `category` | VARCHAR(64) | Not Null | Domain tag (`CLOUD`, `ENGINEERING`, `SALES`, `GENERAL`, etc.) |
| `is_active` | BOOLEAN | Not Null | Soft-delete toggle |
| `created_by` | UUID | FK (`users.id`), Nullable | Author admin |
| `created_at` | DATETIME | Not Null | Timestamp |

#### 12. `learning_materials`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Uploaded file ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Tenant foreign key (RLS) |
| `module_id` | UUID | FK (`training_modules.id`), Nullable | Linked course ID |
| `title` | VARCHAR(255) | Not Null | Display title of study file |
| `file_name` | VARCHAR(255) | Not Null | Original sanitized filename |
| `content_type` | VARCHAR(120) | Not Null | MIME type (`application/pdf`, `text/plain`, etc.) |
| `size_bytes` | INTEGER | Not Null | Byte size (`<= 10 MB`) |
| `content_bytes` | BLOB / BYTEA | Not Null | Binary file contents stored durably in PostgreSQL |
| `uploaded_by` | UUID | FK (`users.id`), Nullable | Uploader admin |
| `created_at` | DATETIME | Not Null | Upload timestamp |

#### 13. `assessments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Assessment ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Tenant foreign key (RLS) |
| `title`, `description` | VARCHAR(255) / TEXT | Required / Nullable | Assessment heading and instructions |
| `category`, `difficulty` | VARCHAR(64) / VARCHAR(32) | Not Null | Classification metadata |
| `estimated_minutes` | INTEGER | Not Null | Recommended duration |
| `cover_image_url` | VARCHAR(512) | Nullable | Card cover graphic |
| `passing_score` | FLOAT | Not Null | Pass/certification gate (default `80.0`) |
| `is_universal` | BOOLEAN | Not Null | Marks Company-Wide Universal Entry Diagnostic |
| `target_competency_key` | VARCHAR(64) | Nullable | Target skill key for Certification Exams |
| `is_active` | BOOLEAN | Not Null | Active status |
| `created_by`, `created_at`, `updated_at` | UUID / DATETIME | Mixed | Authorship and timestamps |

#### 14. `assessment_questions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Question ID |
| `organization_id`, `assessment_id` | UUID | FKs, Not Null | Tenant & parent assessment |
| `competency_key` | VARCHAR(64) | Not Null | Skill measured by this question |
| `question_type` | VARCHAR(32) | Not Null | `mcq`, `multi_select`, or `typing` |
| `prompt_text` | TEXT | Not Null | Real-world scenario/challenge prompt |
| `options_json` | JSON | Not Null | Choice strings for `mcq`/`multi_select` |
| `correct_option_index` | INTEGER | Not Null | Correct index for `mcq` |
| `metadata_json` | JSON | Nullable | `rubric_groups`, `forbidden_patterns`, `correct_indices`, `snippet`, `sample_answer` |
| `explanation`, `image_url` | TEXT / VARCHAR(512) | Nullable | Post-submit educational rationale |
| `max_score`, `order_index` | FLOAT / INTEGER | Not Null | Points & question ordering |

#### 15. `assessment_assignments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `assessment_id`, `user_id`, `assigned_by` | UUID | PK + FKs | Assignment mapping |
| `status` | VARCHAR(32) | Not Null | `ASSIGNED`, `COMPLETED` |
| `due_at`, `assigned_at` | DATETIME | Nullable / Required | Due date and assignment timestamp |

#### 16. `assessment_attempts`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `assessment_id`, `user_id` | UUID | PK + FKs | Attempt record |
| `attempt_number` | INTEGER | Not Null | Sequential retake counter |
| `status` | VARCHAR(32) | Not Null | `IN_PROGRESS` or `SUBMITTED` |
| `total_score` | FLOAT | Nullable | Percentage score (`0`â€“`100`) |
| `competency_scores_json` | JSON | Nullable | Per-skill scores for this attempt |
| `ai_analysis_json` | JSON | Nullable | Stored Groq / fallback skill-gap report & study plan |
| `started_at`, `submitted_at` | DATETIME | Required / Nullable | Execution timestamps |

#### 17. `assessment_responses`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `attempt_id`, `question_id`, `user_id` | UUID | PK + FKs | Per-question submission |
| `competency_key` | VARCHAR(64) | Not Null | Evaluated skill key |
| `selected_option_index`, `selected_indices_json`, `response_text` | INT / JSON / TEXT | Mixed | Learner's answer by question type |
| `feedback_json` | JSON | Nullable | Matched/missing rubric criteria & forbidden pattern hits |
| `is_correct` | BOOLEAN | Not Null | Correctness flag |
| `score_awarded`, `max_score` | FLOAT | Not Null | Points earned vs. max |
| `answered_at` | DATETIME | Not Null | Submission timestamp |

#### 18. `training_modules`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `created_by` | UUID | PK + FKs | Course record & author |
| `title`, `description` | VARCHAR(255) / TEXT | Required / Nullable | Course title and overview |
| `competency_key`, `level` | VARCHAR(64) / VARCHAR(32) | Not Null | Target skill & difficulty (`BEGINNER`/`INTERMEDIATE`/`ADVANCED`) |
| `thumbnail_url`, `video_url` | VARCHAR(512) | Nullable | Cover image and primary video URL |
| `video_duration_seconds`, `estimated_minutes`, `xp_reward` | INTEGER | Not Null | Duration metadata & XP payout |
| `lessons_json`, `quiz_json` | JSON | Nullable | Ordered video/reading lessons & end-of-course mastery questions |
| `is_active`, `created_at`, `updated_at` | BOOLEAN / DATETIME | Mixed | Course lifecycle |

#### 19. `module_assignments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `module_id`, `user_id`, `assigned_by` | UUID | PK + FKs | Employee enrollment record |
| `status` | VARCHAR(32) | Not Null | `ASSIGNED`, `IN_PROGRESS`, `COMPLETED` |
| `progress_percent` | FLOAT | Not Null | `0.0` to `100.0` completion progress |
| `completed_lessons_json` | JSON | Nullable | List of completed lesson IDs |
| `quiz_score` | FLOAT | Nullable | Mastery quiz percentage |
| `started_at`, `completed_at`, `assigned_at` | DATETIME | Mixed | Enrollment progress timestamps |

### D. Analytics, Groq Recommendations & Gamification Tables (6 Tables)

#### 20. `employee_skill_snapshots`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id`, `attempt_id` | UUID | PK + FKs | Historical score checkpoint |
| `velmiq_score` | FLOAT | Not Null | True cumulative competency average at submission time |
| `competency_scores_json` | JSON | Not Null | Per-competency cumulative breakdown |
| `assessment_count` | INTEGER | Not Null | Submitted attempt count |
| `recorded_at` | DATETIME | Not Null | Checkpoint timestamp |

#### 21. `learning_recommendations`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Personalized gap recommendation |
| `competency_key` | VARCHAR(64) | Not Null | Weak skill (`< 80%`) |
| `recommended_module_id` | UUID | FK (`training_modules.id`), Nullable | Recommended course |
| `recommended_assessment_id` | UUID | FK (`assessments.id`), Nullable | Matching Certification Exam |
| `reason`, `ai_summary` | TEXT | Required / Nullable | Diagnostic explanation & study plan |
| `ai_provider` | VARCHAR(32) | Nullable | `groq` or `deterministic` |
| `priority`, `status` | VARCHAR(16) / VARCHAR(32) | Not Null | `HIGH`/`MEDIUM`, `ACTIVE`/`COMPLETED`/`DISMISSED` |
| `created_at`, `updated_at` | DATETIME | Not Null | Recommendation timestamps |

#### 22. `game_attempts`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Skill Arena practice run |
| `game_key`, `game_title`, `competency_key` | VARCHAR | Not Null | Drill identifier and mapped skill |
| `status`, `score`, `accuracy_percent` | VARCHAR / FLOAT | Mixed | Completion state and practice accuracy (isolated from `velmiq_score`) |
| `correct_count`, `total_count`, `xp_earned` | INTEGER | Not Null | Counters & engagement XP |
| `started_at`, `completed_at` | DATETIME | Required / Nullable | Timestamps |

#### 23. `employee_gamification_profiles`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Engagement profile (unique per user) |
| `xp_total`, `level` | INTEGER | Not Null | Cumulative XP & computed Explorer/Master tier |
| `current_streak_days`, `longest_streak_days` | INTEGER | Not Null | Daily learning streak counters |
| `last_activity_date`, `updated_at` | DATE / DATETIME | Mixed | Streak calculation reference |

#### 24. `employee_badges`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Earned achievement record |
| `badge_key`, `badge_name`, `description` | VARCHAR | Not Null | Catalog badge metadata |
| `unlocked_at` | DATETIME | Not Null | Unlock timestamp |

#### 25. `employee_activities`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Chronological learner timeline event |
| `activity_type`, `reference_type`, `reference_id` | VARCHAR | Not Null | e.g., `ASSESSMENT_SUBMITTED`, `LESSON_COMPLETED`, `XP_AWARDED` |
| `title`, `details_json`, `occurred_at` | VARCHAR / JSON / DATETIME | Mixed | Activity headline, payload, and time |


---

# 12. GUI Design

Velmiq enforces a high-contrast light enterprise visual design (`#FFFFFF` surfaces on `#F8FAFC` slate canvas, `#0F172A` headings, `#2563EB` primary accent) paired with responsive navigation across desktop and mobile viewports and the bespoke geometric `VelmiqLogo`.

## 12.1 Complete Screen & Route Inventory

| Role Scope | Route Path | React Screen Component | Primary Function |
|---|---|---|---|
| **Public** | `/` | `LandingPage` | Marketing overview, interactive HeroWorkbench, live Diagnostic Simulator, 8-competency matrix & Role Portals |
| **Public** | `/login` | `LoginPage` | Organization auto-discovery + unified sign-in form |
| **Public** | `/forgot-password` | `ForgotPasswordPage` | Non-enumerating email password reset request |
| **Public** | `/reset-password` | `ResetPasswordPage` | Tokenized new password setup |
| **Public** | `/accept-invitation` | `AcceptInvitationPage` | First-time employee/admin onboarding password activation |
| **Superadmin** | `/superadmin` | `SuperadminOverviewPage` | Platform KPIs, active org counts & system summary |
| **Superadmin** | `/superadmin/organizations` | `OrganizationsListPage` | Searchable organization directory |
| **Superadmin** | `/superadmin/organizations/new` | `CreateOrganizationPage` | Provision new tenant org + initial Org Admin + auto-seed |
| **Superadmin** | `/superadmin/organizations/:id` | `OrganizationDetailPage` | Edit org metadata & suspend/activate tenant status |
| **Superadmin** | `/superadmin/activity`, `/superadmin/audit-logs` | `SuperadminAuditLogsPage` | Platform-wide security & operational audit trail |
| **Superadmin** | `/superadmin/settings` | `SuperadminSettingsPage` | Safeguarded multi-factor platform reset & Superadmin settings |
| **Org Admin / Sub Admin** | `/org`, `/subadmin` | `OrgOverviewPage` / `SubadminOverviewPage` | Tenant readiness overview & permission-filtered navigation |
| **Org Admin / Sub Admin** | `/org/analytics`, `/subadmin/analytics` | `OrgAnalyticsPage` | Org readiness score, dynamic competency distribution, gaps & department chart |
| **Org Admin / Sub Admin** | `/org/executive`, `/subadmin/executive` | `ExecutiveIntelligencePage` | C-suite ROI pre/post training delta & department risk ranking |
| **Org Admin / Sub Admin** | `/org/learning`, `/subadmin/learning` | `LearningManagementPage` | **4-Tab LMS Studio**: Skills Catalog, Course & File Studio, Universal & Exam Builder, Library & Assign |
| **Org Admin / Sub Admin** | `/org/employees`, `/subadmin/employees` | `EmployeesPage` | Employee table, department filter & status toggles |
| **Org Admin / Sub Admin** | `/org/employees/new`, `/subadmin/employees/new` | `AddEmployeePage` | Invite employee + trigger tokenized activation email |
| **Org Admin / Sub Admin** | `/org/employees/:id/performance`, `/subadmin/employees/:id/performance` | `EmployeePerformanceDetailPage` | Individual learner drill-down analytics & snapshots |
| **Org Admin / Sub Admin** | `/org/subadmins`, `/subadmin/subadmins` | `SubAdminsPage` | Delegated Sub-Admin directory |
| **Org Admin / Sub Admin** | `/org/subadmins/new`, `/subadmin/subadmins/new` | `AddSubAdminPage` | Invite new Sub-Admin with initial permissions |
| **Org Admin / Sub Admin** | `/org/subadmins/:id/permissions`, `/subadmin/subadmins/:id/permissions` | `ManagePermissionsPage` | Check-grid management of 24 RBAC permissions |
| **Org Admin / Sub Admin** | `/org/departments`, `/subadmin/departments` | `DepartmentsPage` | Department CRUD & member assignment |
| **Org Admin / Sub Admin** | `/org/details`, `/subadmin/details` | `OrganizationDetailsPage` | Tenant profile details & contact settings |
| **Org Admin** | `/org/audit-logs` | `OrgAuditLogsPage` | Tenant-scoped immutable audit log viewer |
| **Org Admin / Sub Admin** | `/org/settings`, `/subadmin/settings` | `OrgSettingsPage` | Account & password settings |
| **Employee** | `/employee` | `EmployeeOverviewPage` | Dynamic Next-Step Banner, 4 KPI tiles, 3-Step cards, **Groq AI Study Plan**, Dynamic Skill Grid |
| **Employee** | `/employee/assessments` | `EmployeeAssessmentsPage` | Universal Entry Tests, Certification Exams (`80%+`), Exam Runner & Groq AI Attempt Review |
| **Employee** | `/employee/courses` | `EmployeeCoursesPage` | 5-Step Studio: YouTube/MP4 Video, Reading & **Downloadable Study Files**, Case Study, Checklist & Mastery Test |
| **Employee** | `/employee/certificates` | `EmployeeCertificatesPage` | Earned `80%+` Printable Certificates (`VLM-...`) & Badge Vault |
| **Employee** | `/employee/arena` | `EmployeeArenaPage` | 6 Interactive 2-minute Practice Challenges (`+25 XP`) |
| **Employee** | `/employee/leaderboard` | `EmployeeLeaderboardPage` | Ranked Podium & Table (employees only) |
| **Employee** | `/employee/profile` | `EmployeeProfilePage` | Unified responsive Profile, Org Metadata & Password update |

---

## 12.2 Screen Specifications & Visual Evidence Slots

> All 18 live Full-HD screenshots captured from `https://valmiq.pages.dev` are stored in `docs/screen/` and embedded directly below.

### 12.2.1 Public Interface

#### Landing Page (`/`)
- **Role:** Public Visitor
- **Purpose & Elements:** Top navigation bar with `VelmiqLogo`, hero call-to-action, interactive `HeroWorkbench` showing live gap detection preview, interactive `DiagnosticSimulatorSection`, competency overview, and role portal showcase.
- **Validation & States:** Responsive breakpoints from mobile (`375px`) to full-width desktop (`1440px+`), zero horizontal overflow.

![Figure 12.1: Public Landing Page â€” Hero & Interactive Workbench](../screen/01_landing_page.png)  
*Figure 12.1: Public Landing Page (`/`).*

#### Sign-In & Activation Pages (`/login`, `/accept-invitation`, `/reset-password`)
- **Role:** Public / Invited User
- **Purpose & Elements:** Unified credential login (email or `employee_id`), remember-me toggle, forgot-password flow, and tokenized invitation password setup requiring uppercase, lowercase, digit, and special character rules.
- **Validation & States:** Rate limiting feedback (`429`), invalid token notices, inline field validation.

![Figure 12.2: Unified Sign-In Page](../screen/02_login_page.png)  
*Figure 12.2: Unified Login Screen (`/login`).*

---

### 12.2.2 Employee Portal Flow (Step-by-Step Guided UX)

#### Employee Overview (`/employee`)
- **Role:** Employee
- **Purpose & Elements:** Priority Next-Step Banner (surfaces pending Universal Tests or top gap skill), 4 KPI tiles (`Velmiq Score`, `Skills Ready`, `Certificates`, `Practice XP`), 3-Step roadmap cards, **Personalized Skill-Gap & Study Plan** card (`Analyzed by Velmiq AI Coach (Groq)` with direct course & exam links), and Dynamic Competency Grid covering all starter + custom skills.
- **Related APIs:** `GET /api/analytics/employee/me`, `GET /api/learning/my-modules`, `GET /api/learning/my-assessments`.

![Figure 12.3: Employee Overview with Groq AI Skill-Gap & Study Plan](../screen/03_employee_overview.png)  
*Figure 12.3: Employee Overview Dashboard (`/employee`).*

#### Baseline & Certification Exams (`/employee/assessments`)
- **Role:** Employee
- **Purpose & Elements:** Step 1 **Universal Entry Diagnostics**, filterable **Certification Exams** (`80%+` goal), interactive Exam Runner supporting **Single Choice (`mcq`)**, **Select Multiple (`multi_select`)**, and **Hands-On Writing Tests (`typing`)**, plus Attempt Review displaying the Groq AI Skill-Gap report alongside rubric feedback (`matched_criteria`, `missing_criteria`, `forbidden_hits`, `sample_answer`).
- **Related APIs:** `/api/learning/my-assessments`, `/assessments/{id}/start`, `/attempts/{id}/submit`, `/attempts/{id}/review`.

![Figure 12.4: Baseline & Certification Exams Hub](../screen/04_employee_assessments.png)  
*Figure 12.4: Baseline & Certification Exams (`/employee/assessments`).*

![Figure 12.5: Attempt Review with Writing Rubric Breakdown & Strong Answer Example](../screen/05_employee_attempt_review.png)  
*Figure 12.5: Groq AI Skill-Gap Diagnosis & Question Rubric Review.*

#### Video Courses & Downloadable Study Materials (`/employee/courses`)
- **Role:** Employee
- **Purpose & Elements:** Filter tabs (`All`, `Priority Gaps`, `Completed`), course cards with dynamic thumbnails and attached file counts, and a 5-step Course Studio (`1. Video Briefing` with YouTube/MP4 playback, `2. Reading Guide & Downloadable Study Materials`, `3. Examples & Case Study`, `4. Action Checklist & Template`, `5. Skill Mastery Test`).
- **Related APIs:** `/api/learning/my-modules`, `/lessons/{id}/complete`, `/quiz`, `/api/learning/materials/{id}/download`.

![Figure 12.6: Video Courses Catalog â€” Priority Gaps First](../screen/06_employee_courses_catalog.png)  
*Figure 12.6: Video Courses & Skill Tests Catalog (`/employee/courses`).*

![Figure 12.7: 5-Step Course Studio â€” Video Lesson Player](../screen/07_employee_course_video_player.png)  
*Figure 12.7: Course Studio Video Lesson Briefing (`/employee/courses`).*

#### Certificates & Badges (`/employee/certificates`), Skill Arena (`/employee/arena`), Leaderboard (`/employee/leaderboard`), Profile (`/employee/profile`)
- **Role:** Employee
- **Purpose & Elements:** Earned printable certificates (`CertificateModal` with `VLM-...` certificate ID and browser print support), Badge Vault across Platinum/Gold/Silver/Bronze tiers, 6 interactive 2-minute drills, Employee-only ranked podium, and single-page responsive Profile & Password Management.
- **Related APIs:** `/api/learning/games/record`, `/api/learning/leaderboard`, `/api/users/me`, `/api/auth/change-password`.

![Figure 12.8: Printable Certificate & Badge Vault](../screen/08_employee_certificates.png)  
*Figure 12.8: Certificates & Badge Vault (`/employee/certificates`).*

![Figure 12.9: Employee Skill Arena Drills](../screen/09_employee_skill_arena.png)  
*Figure 12.9: Quick 2-Minute Practice Challenges (`/employee/arena`).*

![Figure 12.10: Employee-Only Team Leaderboard](../screen/10_employee_leaderboard.png)  
*Figure 12.10: Team Leaderboard (`/employee/leaderboard`).*

![Figure 12.11: Unified Profile & Security Settings](../screen/11_employee_profile.png)  
*Figure 12.11: Unified Employee Profile & Password Page (`/employee/profile`).*

---

### 12.2.3 Organization Admin & Sub-Admin Interface

#### Organization Overview (`/org`) & Add Employee (`/org/employees/new`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Tenant summary metrics (employees, pending invites, Sub Admins, departments), plus onboarding form generating single-use tokenized email invitations.
- **Related APIs:** `GET /api/organization/dashboard`, `POST /api/users`.

![Figure 12.12: Organization Overview Dashboard](../screen/12_org_overview.png)  
*Figure 12.12: Organization Overview (`/org`).*

![Figure 12.15: Add Employee & Dispatch Email Invite](../screen/15_org_add_employee.png)  
*Figure 12.15: Add Employee Form (`/org/employees/new`).*

#### Learning Management Studio (`/org/learning` / `/subadmin/learning`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Summary KPI strip (`Skills Catalog`, `Courses`, `Tests & Exams`, `Study Files`), 1-click Starter Curriculum Sync, and 4 interactive tabs:
  1. `1. Skills & Subjects`: Create/delete custom domain competencies.
  2. `2. Course & File Studio`: Upload study PDFs/notes (`FileReader` base64 â†’ PostgreSQL), add Video & Reading lessons, author `mcq`/`multi_select`/`typing` mastery quizzes, publish & auto-assign.
  3. `3. Universal & Exam Builder`: Author **Universal Entry Tests** or **Certification Exams** with mixed question rubrics.
  4. `4. Library & Assignments`: Targeted employee multi-select, 1-click `Assign All`, file downloads, and item management.
- **Related APIs:** `/api/learning/competencies`, `/api/learning/materials`, `/api/learning/modules`, `/api/learning/assessments`.

![Figure 12.13: Org Admin 4-Tab Learning Management Studio](../screen/13_org_lms_studio.png)  
*Figure 12.13: Organization Admin Learning Management Studio (`/org/learning`).*

#### Organization & Executive Intelligence (`/org/analytics`, `/org/executive`, `/org/employees/:id/performance`)
- **Role:** Organization Admin / Sub Admin (`reports.view`, `reports.executive`, `reports.export`)
- **Purpose & Elements:** Aggregate Velmiq Score across assessed workforce, unassessed employee counter, dynamic competency bar chart covering starter + custom skills, department comparisons, pre/post training effectiveness delta, individual drill-downs, and CSV download trigger.
- **Related APIs:** `/api/analytics/organization`, `/api/analytics/executive`, `/api/analytics/employees/{id}`, `/api/analytics/export`.

![Figure 12.14: Organization Intelligence & Analytics Dashboard](../screen/14_org_analytics.png)  
*Figure 12.14: Organization Intelligence & Competency Analytics (`/org/analytics`).*

#### Team, Sub-Admin Permissions & Departments (`/org/employees`, `/org/subadmins/new`, `/org/departments`, `/org/audit-logs`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Employee creation & activation controls, Sub-Admin 24-permission delegation checklist, department CRUD cards, and filterable tenant audit log table.

![Figure 12.16: Sub-Admin RBAC Permission Delegation Matrix](../screen/16_org_subadmin_permissions.png)  
*Figure 12.16: Sub-Admin Onboarding & Granular Permission Matrix (`/org/subadmins/new`).*

---

### 12.2.4 Superadmin Interface (`/superadmin`)

- **Role:** `SUPERADMIN`
- **Purpose & Elements:** Platform overview metrics, Create Organization workflow (with initial Org Admin + 8-skill auto-seeder), organization status suspension/activation controls, cross-tenant Audit Logs viewer, and Safeguarded Platform Reset modal.
- **Related APIs:** `/api/superadmin/*`, `/api/analytics/platform`, `/api/audit-logs`.

![Figure 12.17: Superadmin Platform Overview Console](../screen/17_superadmin_overview.png)  
*Figure 12.17: Superadmin Platform Overview Console (`/superadmin`).*

![Figure 12.18: Superadmin Create Organization Form](../screen/18_superadmin_create_org.png)  
*Figure 12.18: Superadmin Create Organization & Invite Admin (`/superadmin/organizations/new`).*


---

# 13. MIS Reports Design

Velmiq provides Management Information System (MIS) dashboards, AI-assisted diagnostic reports, and exportable records tailored to each leadership and learner role inside [analytics_service.py](file:///c:/Gitlab/collage%20project/valmiq/backend/app/services/analytics_service.py).

## 13.1 MIS Report Catalogue

| Report Name | Primary Consumer | Source Tables | Parameters & Output Format |
|---|---|---|---|
| **Organization Intelligence Report** | Org Admin / Sub Admin (`reports.view`) | `assessment_attempts`, `assessment_responses`, `users`, `departments`, `organization_competencies`, `module_assignments` | Filter by `department_id`, `start_date`, `end_date`; live cards, competency averages, skill gaps (`< 70%`), department comparison |
| **Executive Workforce Readiness & ROI Report** | Org Admin / Sub Admin (`reports.executive`) | `employee_skill_snapshots`, `assessment_attempts`, `module_assignments` | Pre-training vs. post-training score improvement delta, assessed coverage %, top & lowest readiness departments |
| **Individual Employee Diagnostic Profile** | Employee & Permitted Admin | `assessment_responses`, `employee_skill_snapshots`, `game_attempts`, `learning_recommendations`, `employee_badges` | Cumulative `velmiq_score`, strengths (`>= 75%`), weaknesses (`< 70%`), historical snapshots, activity feed |
| **Groq AI Skill-Gap & Study Plan Report** | Employee | `assessment_attempts.ai_analysis_json`, `learning_recommendations`, `training_modules`, `assessments` | Plain-English summary, `HIGH`/`MEDIUM` priority gap rationale per missed concept, matching course & exam links |
| **Analytics CSV Export (Individual / Department)** | Org Admin / Sub Admin (`reports.export`) | Dynamic `get_org_competency_catalog` + employee/department aggregates | Query params: `department_id`, `start_date`, `end_date`, `include_individual_details`; formula-sanitized `.csv` download + audit entry |
| **Team Engagement & Practice Leaderboard** | Employee & Org Team | `employee_gamification_profiles`, `employee_skill_snapshots`, `users` | Strictly `role = EMPLOYEE`; XP totals, daily streaks, badges, latest `velmiq_score` |
| **Platform Readiness & Audit Trail Report** | Superadmin / Org Admin | `organizations`, `users`, `audit_logs`, `assessment_attempts` | Paginated event logs (`action`, `actor_user_id`, `target_type`, `timestamp`) and tenant adoption stats |

---

## 13.2 Report Data Structures & Illustrative Outputs

### A. Organization Intelligence Report Layout (`/api/analytics/organization`)
| Metric Field | Calculation Basis | Example Output |
|---|---|---|
| `assessed_employees` / `unassessed_employees` | Count of active employees with vs. without valid `ASSESSED` data | `18 Assessed / 4 Unassessed` |
| `organization_average_velmiq_score` | Mean `velmiq_score` across **assessed employees only** (`null` if zero assessed) | `78.45%` |
| `competency_distribution` | Dynamic average across all org starter + custom skills (`organization_competencies`) | `Prompt Engineering: 81.2%`, `Cloud Security: 64.0% (Skill Gap)` |
| `training_effectiveness.average_delta` | Mean `(post_score - pre_score)` for employees who completed training & re-tested | `+14.8%` |

### B. Groq AI Skill-Gap Diagnosis Structure (`ai_analysis_json`)
```json
{
  "provider": "groq",
  "model": "llama-3.3-70b-versatile",
  "overall_summary": "Scored 65% on Onboarding Diagnostic. Strong in Python Automation (100%); priority improvement needed in Cloud Security.",
  "strengths": ["Python Automation (100% â€” ready for certification)"],
  "skill_gaps": [
    {
      "competency_key": "cloud_security",
      "competency_label": "Cloud Security",
      "score": 40.0,
      "priority": "HIGH",
      "gap_reason": "Missed least-privilege IAM policy boundary principles on production CI roles.",
      "study_plan": "Complete 'Cloud Security & IAM Hardening' + IAM Playbook PDF, then pass 'Cloud Security Specialist Exam' at 80%+.",
      "recommended_module_title": "Cloud Security & IAM Hardening",
      "recommended_assessment_title": "Cloud Security Specialist Exam"
    }
  ]
}
```

### C. Formula-Sanitized CSV Export Columns (`/api/analytics/export`)
- **Individual Detail Mode (`include_individual_details=true`):** `Employee Name`, `Employee ID`, `Email`, `Department`, `Assessment Status`, `Velmiq Score`, `Submitted Assessments`, `Modules Completed`, `Requires Training`, followed dynamically by **every active competency column** in that organization (`[c["label"] for c in org_comps]`).
- **Department Aggregate Mode (`include_individual_details=false`):** `Department`, `Total Employees`, `Assessed Employees`, `Unassessed Employees`, `Average Velmiq Score`, followed dynamically by every active competency column.

---

## 13.3 Enforced Analytical & Reporting Integrity Rules

1. **Zero Imputation for Unassessed Learners:** Unassessed employees retain `assessment_status = "UNASSESSED"` and `velmiq_score = null` (`"Unassessed"` / `"N/A"` in CSV), ensuring organization averages never drop falsely when newly onboarded staff haven't taken a diagnostic yet.
2. **Strict Separation of Engagement XP vs. Competency Proof:** Playing **Skill Arena** 2-minute drills updates `xp_total`, streaks, and `game_summary.average_accuracy`, **never** modifying `velmiq_score` or skill percentages.
3. **Leaderboard Role Isolation:** Both `/api/learning/leaderboard` and analytics employee aggregations strictly exclude `SUPERADMIN`, `ORGANIZATION_ADMIN`, and `SUB_ADMIN` accounts.
4. **CSV Spreadsheet Formula Neutralization:** Helper `_sanitize_csv_cell` prepends `'` to values beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` to prevent CSV injection attacks when administrators open downloads in Excel or Google Sheets.
5. **Audit Trail on Sensitive Exports:** Every CSV export writes an `ANALYTICS_REPORT_EXPORTED` entry in `audit_logs` recording actor identity, department scope, and export mode.


---

# 14. Conclusion and Future Scope

## 14.1 Summary

**Velmiq: AI Skills Assessment & Development Platform** successfully delivers a production-deployed, multi-tenant competency assessment, dynamic Learning Management System, and certification platform. By enforcing a closed-loop **Universal Diagnostic â†’ Hybrid Groq AI Skill-Gap Analysis â†’ Guided Courses & Study Materials â†’ 80%+ Certification** workflow atop a PostgreSQL Row-Level Security foundation, Velmiq replaces generic video playlists and distorted engagement charts with verifiable, domain-agnostic workforce readiness.

## 14.2 Objectives Achieved vs. Implementation Evidence

| Objective | Verified Implementation Evidence |
|---|---|
| **Multi-Tenant Database Isolation** | 25 PostgreSQL tables with `organization_id`, transaction-bound `SET LOCAL app.current_organization_id`, and `ENABLE` + `FORCE ROW LEVEL SECURITY` (`0004`, `0007`) under non-superuser `velmiq_app`. |
| **Granular Anti-Escalation RBAC** | 4 roles + 24 cataloged permissions (`backend/app/permissions/rbac.py`) enforced at FastAPI dependencies and React `ProtectedRoute`, blocking self-modification and role elevation. |
| **Deterministic Applied Evaluation** | Supports `mcq`, `multi_select`, and `typing` prompts graded via `rubric_groups` and `forbidden_patterns` with structured review explanations and `80%+` certificate thresholds (`VLM-...`). |
| **Hybrid Groq LLM Gap Coaching** | `groq_service.py` calls `llama-3.3-70b-versatile` in JSON mode with DB ID validation, `< 80%` completeness guarantees, automatic deterministic fallback, and instant enrollment in matching courses/exams. |
| **Domain-Agnostic Org LMS Studio** | 4-tab studio (`LearningManagementPage.jsx`) supporting custom competencies (`organization_competencies`), PostgreSQL-backed study file uploads/downloads (`learning_materials`), multi-lesson video/reading courses, Universal Entry Tests, and Certification Exams. |
| **Analytical Truth & Live Deployment** | Unassessed users excluded from mean averages, Skill Arena XP isolated from competency scores, live deployment on Cloudflare Pages (`https://valmiq.pages.dev`) + Render (`https://velmiq-api.onrender.com`), verified by **33 passing `pytest` tests**. |

## 14.3 Testing & Verification Summary

- **Automated Backend Suite (`pytest -q`):** All **33 integration and security tests** across test phases (`test_phase9_analytics.py`, `test_phase10_dynamic_lms_groq.py`, and security/auth/RBAC test modules) pass without failure against isolated disposable test databases, verifying cross-tenant rejection (`404`), invitation & password reset tokens, deterministic typing rubrics, custom skills, material byte downloads, and both live-mocked Groq API and deterministic fallback execution.
- **Production Frontend Build (`npm run build`):** Compiles 1,700 modules cleanly into `frontend/dist` and deploys via `wrangler pages deploy` with `/api/*` first-party proxy health confirmed (`200 OK`).

*(Detailed security mechanisms and test breakdown are documented in Chapter 15: [15-SECURITY-AND-TESTING.md](15-SECURITY-AND-TESTING.md).)*

## 14.4 Known Limitations

1. **Inline Study File Storage Bound:** Storing files in PostgreSQL (`learning_materials.content_bytes`) avoids external bucket setup and ephemeral container data loss, but files are intentionally bounded (`10 MB` max) compared to object-store multipart streaming.
2. **External Service Dependencies:** Real-time LLM coaching explanations depend on `GROQ_API_KEY` availability (falling back gracefully to deterministic templates offline), and invitation emails depend on Brevo/Resend/SMTP credentials.
3. **Browser-Based Delivery Only:** Dedicated offline mobile apps are outside current Capstone I scope.

## 14.5 Future Scope

1. **S3 / Cloudflare R2 Object Storage Offload:** Stream large video files (`> 50 MB`) and SCORM/PDF bundles directly via signed R2 URLs while retaining PostgreSQL metadata + RLS policies.
2. **Enterprise Single Sign-On (SAML 2.0 / OIDC):** Integrate Google Workspace, Microsoft Entra ID, and Okta SSO alongside automated SCIM employee provisioning.
3. **AI-Assisted Question Bank Drafting:** Extend the Org Admin LMS Studio so uploaded PDF/Doc study materials can pre-draft editable `mcq` and `typing` question templates via Groq for admin review prior to publishing.
4. **Proctored Exam Timers & Public Certificate Verification URL:** Add countdown timers on timed assessments and a public read-only `/verify/{VLM-ID}` verification page for external employers.
5. **Manager Cohort Scheduling & Notifications:** Automated periodic reassessment reminders and Slack/Teams digest webhooks when team skill gaps emerge.

## 14.6 References

1. FastAPI Documentation â€” https://fastapi.tiangolo.com/
2. SQLAlchemy 2.0 & Alembic Documentation â€” https://docs.sqlalchemy.org/
3. PostgreSQL Row Security Policies â€” https://www.postgresql.org/docs/current/ddl-rowsecurity.html
4. React 18 & React Router Documentation â€” https://react.dev/
5. Groq Cloud API Documentation â€” https://console.groq.com/docs
6. OWASP Cheat Sheet Series (Session Management, CSRF, CSV Injection) â€” https://cheatsheetseries.owasp.org/


---

# 15. Security Architecture & Testing Verification

This supplementary engineering chapter documents Velmiq's security defense-in-depth controls and verified automated testing evidence for academic evaluation.

## 15.1 Defense-in-Depth Security Controls

| Control Layer | Implementation Mechanism | File Reference |
|---|---|---|
| **Password Hashing** | **Argon2id** via `argon2-cffi` with strong validation (minimum 8 chars including uppercase, lowercase, number, and special character) | `backend/app/core/security.py` |
| **Session & Token Storage** | Server-side `user_sessions`, `invitation_tokens`, and `password_reset_tokens` store HMAC-SHA256 / SHA-256 digests rather than raw secret strings | `backend/app/services/auth_service.py` |
| **Cookie & CSRF Protection** | `HttpOnly`, `SameSite=Lax`, `Secure` (production) session cookies + companion `velmiq_csrf` cookie matched against `X-CSRF-Token` header on all state-changing calls | `backend/app/core/csrf.py`, `frontend/functions/api/[[path]].js` |
| **Database Tenant Isolation** | PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` using `SET LOCAL app.current_organization_id` under non-superuser role `velmiq_app` | `backend/app/core/database.py`, `migrations/0004` & `0007` |
| **Anti-Escalation RBAC** | 24 granular permissions with checks blocking Sub-Admins from editing self-permissions or assigning unheld/Org-Admin privileges | `backend/app/permissions/rbac.py` |
| **Rate Limiting & Anti-Enumeration** | Sliding-window rate limiters on `/login` (10/min), `/superadmin/login` (8/min), `/forgot-password` (5/min), `/accept-invitation` (10/min); uniform responses | `backend/app/core/rate_limit.py`, `routes/auth.py` |
| **CSV Formula Injection Defense** | Prefixes `'` before leading `=`, `+`, `-`, `@`, `\t`, `\r` in all analytics CSV exports | `backend/app/services/analytics_service.py` |
| **Protected Destructive Ops** | Superadmin platform reset requires both live password verification and exact confirmation string `DELETE ALL PLATFORM DATA` | `backend/app/routes/superadmin.py` |

---

## 15.2 Automated Verification Evidence (`pytest` + Frontend Build)

Every phase of Velmiq is backed by automated API & integration test suites executed via `pytest -q` (`33 passed, 0 failed`):

### Core Verification Coverage

1. **Authentication, Sessions & Token Lifecycles:**
   - Verified unified login org auto-detection, rate limiting enforcement, cookie issuance, `X-CSRF-Token` enforcement on mutations, single-use activation & password reset token consumption, and revocation of stale sessions on password change/reset.
2. **Multi-Tenant Isolation & RBAC Anti-Escalation:**
   - Verified Organization A users cannot access, list, download materials (`404`), or delete custom skills/courses belonging to Organization B.
   - Verified Sub-Admins without `reports.executive`, `reports.export`, or `training.manage` receive `403 Forbidden`, and Sub-Admins holding `subadmin.update` are blocked from escalating their own privileges.
3. **Analytics Truth & Leaderboard Integrity (`tests/test_phase9_analytics.py`):**
   - Verified newly created unassessed employees retain `assessment_status == "UNASSESSED"` and `velmiq_score is None` even after earning Skill Arena XP.
   - Verified organization averages ignore unassessed employees (`no 0% imputation`).
   - Verified `GET /api/learning/leaderboard` excludes `ORGANIZATION_ADMIN` and `SUB_ADMIN` users.
   - Verified `POST /api/superadmin/organizations` auto-seeds 8 courses and 8 assessments (76 mixed questions) and newly activated employees receive automatic curriculum assignments.
4. **Dynamic Multi-Domain LMS, Study Files & Groq LLM Flow (`tests/test_phase10_dynamic_lms_groq.py`):**
   - Verified creation & deletion of custom non-AI skills (`cloud_security`, `python_automation`).
   - Verified base64 PDF upload (`learning_materials`), exact byte integrity on `/api/learning/materials/{id}/download`, and cross-tenant download isolation (`404`).
   - Verified multi-lesson custom course (`video` + `reading` + linked PDF + `typing` quiz) grading with `rubric_groups`.
   - Verified Universal Entry Diagnostic (`is_universal=True`) submission triggers both **Groq LLM API (`provider == "groq"`)** (via mocked HTTP JSON response) and **deterministic fallback (`provider == "deterministic"`)**, auto-enrolling matching gap courses & certification exams (`recommended_module_id`, `recommended_assessment_id`) and appearing dynamically in `/api/analytics/organization` and `/api/analytics/export`.
5. **Production Build & Live Cloud Health Verification:**
   - `frontend/npm run build`: `vite build` transformed `1,700` modules with exit code `0`.
   - Live smoke checks against `https://valmiq.pages.dev/` and `https://velmiq-api.onrender.com/api/health` returned HTTP `200` with `{"status":"ok","database":"connected","service":"velmiq"}`.

