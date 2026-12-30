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

  subgraph API["3. Application & AI Orchestration Layer (Render Docker • FastAPI)"]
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
| **Study Material Persistence** | Base64 JSON upload → PostgreSQL `LargeBinary` (`<= 10 MB`) | Zero external S3/Cloudinary dependency and zero ephemeral disk loss on Render; bounded to 10 MB per document to preserve DB efficiency. |
| **Admin Leaderboard Exclusion** | Server query explicitly restricts leaderboard to `UserRole.EMPLOYEE` | Keeps competitive XP meaningful and prevents admin operational tests from skewing learner rankings. |
