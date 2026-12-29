# 5. Feasibility Study

Before engineering **Velmiq**, technical, economic, operational, schedule, legal, and risk dimensions were evaluated to confirm viability for Capstone Project – I and real multi-tenant deployment.

## 5.1 Technical Feasibility

- **Proven Stack:** FastAPI, SQLAlchemy 2.0, PostgreSQL, and React 18 cleanly satisfy multi-tenant REST APIs, complex analytics aggregation, binary file storage (`learning_materials`), and responsive client UI without introducing fragile microservice overhead.
- **Database Isolation:** PostgreSQL native Row-Level Security (`FORCE ROW LEVEL SECURITY`) guarantees tenant boundary enforcement directly inside the database engine, preventing accidental data leakage even if an application query omits a `WHERE organization_id = ...` clause.
- **AI Integration Without GPU Hosting:** Using Groq's inference API avoids local model training infrastructure while a built-in deterministic fallback guarantees the assessment pipeline never blocks if external AI calls time out or `GROQ_API_KEY` is unconfigured.

## 5.2 Economic Feasibility

- **Zero Licensing Cost:** All core frameworks (Python, FastAPI, PostgreSQL, React, Tailwind CSS, Vite, Docker) are open-source.
- **Cloud-Free-Tier Friendly:** Cloudflare Pages hosts the static React SPA and Edge API proxy at zero cost for standard traffic; Render Web Service + managed PostgreSQL free/starter plans host the Dockerized backend, while Groq offers developer API tiers suitable for low-token JSON skill-gap summaries.
- **Storage Efficiency:** Storing compact course PDFs/guides (up to `10 MB`) in PostgreSQL eliminates separate paid object-storage buckets for small-to-medium organizations.

## 5.3 Operational Feasibility

- **Clear Guided Navigation:** Users never face empty generic admin tables. Newly activated employees see a dynamic **Step 1 → Step 2 → Step 3** flow tailored to their exact diagnostic status, while Organization Admins operate a unified 4-tab LMS Studio (`1. Skills & Subjects`, `2. Course & File Studio`, `3. Universal & Exam Builder`, `4. Library & Assignments`).
- **Low Onboarding Friction:** Invitees activate accounts via one-click tokenized emails, and Organization Admins can bootstrap a full 8-skill starter curriculum with one button or author custom non-AI domain content immediately.

## 5.4 Project Schedule (14-Week Capstone Plan)

| Weeks | Phase | Key Engineering Deliverables |
|---|---|---|
| **1 – 2** | Planning & Requirements | Domain research, 4-role RBAC specification, PostgreSQL multi-tenant RLS design, UI wireframes |
| **3 – 5** | Core Auth & Multi-Tenancy | FastAPI project setup, Alembic migrations, Superadmin, Organization/Department/User IAM, Invite & Reset emails, `user_sessions` + CSRF |
| **6 – 8** | Curriculum & Deterministic Grading | Competency catalog, 8 starter video courses, 76 mixed-type challenges (`mcq`, `typing`, `multi_select`), Skill Arena drills, Certificates (`80%+`) |
| **9 – 10** | Analytics & Intelligence Engine | Unassessed-truth metrics, `EmployeeSkillSnapshot` trend tracking, Organization/Executive dashboards, sanitized CSV export, Leaderboard isolation |
| **11 – 12** | Dynamic LMS Studio & Groq LLM | `organization_competencies`, `learning_materials` upload/download, `is_universal` entry tests, `groq_service.py` + fallback, synced Employee Portal |
| **13 – 14** | Testing, Documentation & Cloud Release | Full `pytest` suite (**33 tests**), Cloudflare Pages Proxy + Render deployment verification, living `AGENTS.md`, Capstone Report & PPT |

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
