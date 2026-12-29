# 4. Tools and Technology

## 4.1 Technology Stack and Engineering Justification

| Layer | Technology / Library | Justification & Trade-Off Analysis |
|---|---|---|
| **Frontend UI** | **React 18.3 + Vite 6.0** | Component-driven SPA with fast Hot Module Replacement and clean code bundling. Requires client route guards synchronized with server RBAC verification. |
| **Styling & Icons** | **Tailwind CSS 3.4 + Lucide React** | High-contrast utility-first styling ensures consistent light enterprise aesthetics (`#FFFFFF` / `#F8FAFC` / `#0F172A` / `#2563EB`) across desktop and mobile viewports. |
| **Routing & HTTP** | **React Router DOM 6.28 + Axios 1.7** | Role-guarded nested routes plus an Axios interceptor that enables `withCredentials: true` and automatically injects the `X-CSRF-Token` header on mutating requests. |
| **Backend API** | **Python 3.11 + FastAPI 0.141 + Pydantic 2.11** | High-performance async/sync Python APIs with strict Pydantic schema validation, automatic OpenAPI (`/docs`) generation, and clean dependency-injected RBAC guards. |
| **ORM & Migrations** | **SQLAlchemy 2.0 + Alembic** | Strongly typed ORM models paired with versioned schema migrations (`0001`–`0007`) ensuring deterministic upgrades across local SQLite tests and production PostgreSQL. |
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
| `BREVO_API_KEY`, `RESEND_API_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL` | Ordered email delivery configuration (Brevo HTTPS → Resend HTTPS → SMTP). |

### Frontend Environment Variables (`frontend/`)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Optional API base URL (defaults to empty string `""` so production requests route cleanly through `/api/*` Cloudflare proxy). |
| `BACKEND_URL` *(Pages Function)* | Target Render origin (`https://velmiq-api.onrender.com`) read by `frontend/functions/api/[[path]].js`. |

## 4.3 Deployment Topology & Startup Lifecycle

1. **Backend (`https://velmiq-api.onrender.com`):** Pushing to `main` triggers Render's `backend/Dockerfile` build. On boot, `backend/entrypoint.sh` executes:
   - `alembic upgrade head` (applies schema migrations `0001`–`0007` including RLS policies),
   - `python -m app.cli.init_superadmin` (creates/verifies root Superadmin),
   - `python -m app.cli.seed_platform` (idempotently seeds system roles, 25 RBAC permissions, and demo tenant data if configured),
   - `uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
2. **Frontend (`https://valmiq.pages.dev`):** Built via `npm run build` into `frontend/dist` and deployed via `npx wrangler pages deploy dist --project-name=valmiq --branch=main`, alongside the serverless Edge Proxy in `frontend/functions/api/[[path]].js`.
