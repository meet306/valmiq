# Velmiq — Project Context & Engineering Memory

This file is automatically read by Antigravity (Desktop, CLI, Web, and **Antigravity Mobile Remote Agents**) whenever working in the `valmiq` repository so every session starts with full project history and constraints.

---

## 0. Mandatory Living-Memory Rule (For Every AI Agent)
- **Update `AGENTS.md` Every Time:** Before finishing ANY task that adds, edits, or removes features, routes, database tables/migrations, API endpoints, UI/UX flows, or deployment configs, **you MUST update the relevant sections of `AGENTS.md` AND append a concise entry under `## 6. Recent Change History`**, then commit it alongside your changes (or right after pushing).
- **Never Skip This Rule:** Every future AI session (on Mobile Remote Agents, Web, CLI, or Desktop) relies on this file as its single source of truth for how everything in Velmiq currently works and what decisions were already made.

---

## 1. What Velmiq Is
**Velmiq** is a multi-tenant **AI Skills Assessment, Gap Remediation & Certification Platform** (`VELMIQ: AI Skills Assessment & Development Platform`).

- **Live Frontend:** `https://valmiq.pages.dev` (Cloudflare Pages, direct `wrangler pages deploy` from `frontend/dist`)
- **Live Backend API:** `https://velmiq-api.onrender.com` (Render Docker Web Service, auto-deploys from `main`)
- **GitHub Repo:** `https://github.com/meet306/valmiq.git` (`main` branch)
- **Project Certificate:** `docs/Certificate.pdf` — **do not rename or delete**.

---

## 2. Tech Stack & Core Architecture
- **Frontend (`frontend/`):** React `18.3`, Vite `6.0`, Tailwind CSS `3.4`, React Router DOM `6.28`, Axios `1.7` (`withCredentials: true`, automatic `X-CSRF-Token` header), `lucide-react`.
- **Backend (`backend/`):** Python `3.11`, FastAPI `0.141`, SQLAlchemy `2.0`, Alembic migrations, Pydantic `2.11`, `argon2-cffi` password hashing, `pytest` + `httpx`.
- **Database:** PostgreSQL (`25` relational tables across Tenant/IAM, Custom Skills/Materials/LMS, Curriculum/Assessments, and Analytics/Gamification). Every tenant table uses `organization_id` protected by **PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY`** bound per transaction in `backend/app/core/database.py`.
- **AI Gap Analysis (Groq LLM):** `backend/app/services/groq_service.py` uses `GROQ_API_KEY` (`GROQ_MODEL`, default `llama-3.3-70b-versatile`) with a deterministic rubric fallback when offline/unconfigured to diagnose skill gaps (`< 80%`) on submitted universal diagnostics and recommend matching courses + certification exams.
- **Email Delivery:** HTTPS Brevo API (`BREVO_API_KEY`) with Resend & SMTP fallbacks (`backend/app/services/email_service.py`).
- **Same-Origin Cookie Proxy:** `frontend/functions/api/[[path]].js` proxies `/api/*` on `valmiq.pages.dev` to `BACKEND_URL` and strips `Domain=` from `Set-Cookie` headers so `HttpOnly` sessions + CSRF cookies remain first-party.

---

## 3. UI/UX & Product Conventions (Enforced Across All Work)
- **Visual Style:** High-contrast light enterprise UI (`#FFFFFF` cards on `#F8FAFC` slate background, `#0F172A` text, `#2563EB` accent). **Never** use dark-purple neon AI gradients, `Sparkles` icon clutter, or buzzword-heavy AI-sounding copy—keep language simple, direct, and human.
- **Brand Identity:** Always use the bespoke geometric "V" component `frontend/src/components/VelmiqLogo.jsx` and `frontend/public/favicon.svg` (never generic shield icons).
- **Landing Page (`/`):** `frontend/src/pages/public/LandingPage.jsx` with full-width edge-to-edge layout (`w-full px-5 sm:px-8 lg:px-12 xl:px-16`), interactive `HeroWorkbench`, live `DiagnosticSimulatorSection`, `CompetencyMatrixSection` (8 competencies), and `RolePortalsSection`.
- **Org Admin LMS Studio (`frontend/src/pages/organization-admin/LearningManagementPage.jsx`):** 4-tab studio supporting unlimited custom skills/subjects (`organization_competencies`), multi-lesson course creation (YouTube/MP4 videos, text/reading guides, uploaded PDF/TXT/DOCX/PPTX/CSV study materials stored in `learning_materials`, mastery quizzes), Universal Entry Tests (`is_universal=True`), and Certification Exams (`target_competency_key`).
- **Employee Portal Flow (Sidebar & Dedicated Pages):**
  1. `Overview` (`/employee` -> `EmployeeOverviewPage.jsx`): Dynamic Next-Step Banner + 4 KPI tiles + 3-Step cards + Groq AI Skill-Gap & Recommendation panel + Dynamic Skill Grid (starter + custom skills).
  2. `Baseline & Exams` (`/employee/assessments` -> `EmployeeAssessmentsPage.jsx`): Universal Entry Diagnostics (`is_universal`) + Certification Exams (`80%+` pass goal) + Groq AI Skill-Gap Report + detailed rubric review.
  3. `Video Courses` (`/employee/courses` -> `EmployeeCoursesPage.jsx`): 5-step studio (`1. Video Briefing` via `VideoLessonPlayer.jsx`, `2. Reading Guide & Downloadable Study Files`, `3. Examples & Case Study`, `4. Checklist & Template`, `5. Skill Mastery Test`). Starter AI courses enriched via `frontend/src/data/courseCurriculumData.js`; custom org courses render dynamic lessons and downloadable PostgreSQL-backed files.
  4. `Certificates` (`/employee/certificates` -> `EmployeeCertificatesPage.jsx`): Earned `80%+` printable PDF certificates (`VLM-...`, `CertificateModal.jsx`) + Badge Vault.
  5. `Skill Arena` (`/employee/arena` -> `EmployeeArenaPage.jsx`): 6 interactive 2-minute typing + scenario drills (`+25 XP`).
  6. `Team Leaderboard` (`/employee/leaderboard` -> `EmployeeLeaderboardPage.jsx`): Ranked podium & table (**employees only — strictly exclude admins**).
  7. `Profile & Settings` (`/employee/profile` -> `EmployeeProfilePage.jsx`): Unified responsive single page combining Personal/Org details + Password update.

---

## 4. Analytical & Assessment Integrity Rules
- **Baseline → Remediation → Certification:** New learners take the 16-challenge Baseline Diagnostic first (`mcq`, `typing`, `multi_select`). Skills `< 80%` trigger prioritized gap courses; passing a certification exam at `>= 80%` unlocks the printable certificate & gold badge.
- **Deterministic Grading:** Typing challenges (`prompt_engineering`, PII/token log sanitization, hallucination spotting, workflow guardrails) are graded deterministically using `rubric_groups` and `forbidden_patterns` in backend code.
- **Metric Truth:** Never count unassessed employees as `0%` in `velmiq_score` averages; keep participation XP/streaks strictly separate from competency assessment scores (`EmployeeSkillSnapshot`); never include non-employee roles on the employee leaderboard.

---

## 5. Deployment Workflow
- **Backend (`velmiq-api.onrender.com`):** Pushing to `main` triggers Render Docker build (`backend/Dockerfile`) -> `backend/entrypoint.sh` (`alembic upgrade head` -> `init_superadmin` -> `seed_platform` -> `uvicorn`) -> `/api/health`.
- **Frontend (`valmiq.pages.dev`):** Build locally and deploy via Wrangler CLI (`ad_hoc` Cloudflare Pages project):
  ```powershell
  cd frontend
  npm run build
  npx wrangler pages deploy dist --project-name=valmiq --branch=main
  ```
- **Local Docker Stack:** `docker-compose.yml` (`postgres` with non-superuser `velmiq_app` via `docker/postgres/init-velmiq-role.sh`, `backend`, `frontend` nginx proxy).

---

## 6. Recent Change History (Keep Appended on Every Task)
- **`2026-12-30`:** Organized `docs/` into clean browsable documentation folders (`docs/report/*.md`, `docs/diagram/` with 7 architecture/UML/ER diagrams, `docs/screen/` with 18 Full-HD UI screenshots, plus `docs/README.md`) and updated all report Markdown image references.
- **`2026-12-29`:** Added final GLS University Group 08 submission PDFs in `docs/`: `GrpNo_08_College_Certificate.pdf`, `GrpNo_08_Project_Presentation.pdf`, and `GrpNo_08_Project_Report.pdf` (preserving `docs/Certificate.pdf`).
- **`2026-12-29`:** Created complete GLS University Group 08 Capstone Project – I Report in `docs/report/` (`00` through `15` modular Markdown chapters + combined `VELMIQ_COMPLETE_REPORT.md` + `images/` UML diagrams & screen evidence slots).
- **`2026-12-29`:** Expanded Velmiq into a domain-agnostic LMS (`organization_competencies`, `learning_materials`, migration `0007_dynamic_lms_and_groq_gap.py`), added Universal Entry Tests (`is_universal`), Certification target tracking (`target_competency_key`), Groq LLM API skill-gap diagnosis (`groq_service.py`) with automatic course/exam recommendations, rebuilt Org Admin `LearningManagementPage.jsx` as a 4-tab studio, and synced Employee Portal pages (`EmployeeOverviewPage.jsx`, `EmployeeAssessmentsPage.jsx`, `EmployeeCoursesPage.jsx`, `EmployeeCertificatesPage.jsx`).
- **`2026-12-29`:** Added `docs/Certificate.pdf` (Capstone Project I certificate) and created living project memory in `AGENTS.md` with mandatory auto-update instructions for every AI session.
- **`2026-12-09` (`d56fa41`):** Rebuilt all 8 courses in `Video Courses` (`EmployeeCoursesPage.jsx`, `VideoLessonPlayer.jsx`, `courseCurriculumData.js`) into a 5-step studio with reading guides, Bad vs. Good comparison labs, interactive case studies, checklists, and copyable templates.
- **`2026-12-09` (`70fb2ef`):** Redesigned the Employee Portal into a flow-ordered sidebar (`EmployeeShell.jsx`) with 7 dedicated pages (`Overview`, `Baseline & Exams`, `Video Courses`, `Certificates`, `Skill Arena`, `Team Leaderboard`, `Profile & Settings`).
- **`2026-12-09` (`8f12bd8` / `d05faaa`):** Added the full-width interactive public Landing Page (`/`), bespoke geometric `VelmiqLogo` (`VelmiqLogo.jsx` + `favicon.svg`), plain-English copy, and editorial workplace photography.
