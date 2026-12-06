# Velmiq — Multi-Tenant Authentication, RBAC & Organization Foundation

Velmiq is an AI Skills Assessment and Personalized Learning Platform for organizations.  
This Phase 1 foundation implements multi-tenant PostgreSQL isolation, server-side session authentication, Role-Based Access Control (RBAC), organization/user onboarding via SMTP invitations, password management, audit logging, and an enterprise React UI.

---

## Technology Stack

- **Backend**: Python 3.11+, FastAPI, SQLAlchemy 2.0, Pydantic, Alembic, Argon2 (`argon2-cffi`), PostgreSQL (`psycopg2-binary`)
- **Frontend**: React 18 (JavaScript), Vite, Tailwind CSS, React Router, Axios, Lucide React
- **Testing**: Pytest, FastAPI `TestClient`

---

## Project Structure

```text
valmiq/
├── backend/
│   ├── alembic.ini
│   ├── requirements.txt
│   ├── .env.example
│   ├── migrations/
│   │   ├── env.py
│   │   └── versions/
│   │       ├── 0001_initial_schema.py
│   │       ├── 0002_seed_permissions.py
│   │       └── 0003_enable_postgresql_rls.py
│   ├── app/
│   │   ├── main.py
│   │   ├── cli/init_superadmin.py
│   │   ├── core/          # config, database, security, dependencies, rate_limit, tenant RLS
│   │   ├── models/        # 10 SQLAlchemy tables
│   │   ├── permissions/   # granular permission catalog and anti-escalation rules
│   │   ├── routes/        # auth, superadmin, organizations, users, permissions, departments, invitations, audit_logs
│   │   ├── schemas/       # Pydantic request/response contracts
│   │   ├── services/      # business logic and SMTP email templates
│   │   └── utils/         # input normalization and validation
│   └── tests/             # phase 1-8 automated unit, security, and end-to-end tests
└── frontend/
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── components/    # reusable enterprise UI primitives
        ├── context/       # AuthContext (session restoration + permission helpers)
        ├── layouts/       # AuthLayout and DashboardLayout
        ├── pages/
        │   ├── auth/
        │   ├── superadmin/
        │   ├── organization-admin/
        │   ├── subadmin/
        │   └── employee/
        └── services/      # Axios client with HTTP-only cookies & X-CSRF-Token
```

---

## Local Setup & Running

### 1. Prerequisites

- Python `3.11+`
- PostgreSQL `14+`
- Node.js `20+` and `npm`
- An SMTP server (for local testing, a lightweight SMTP catcher such as Mailpit or MailHog works well)

### 2. Configure PostgreSQL

Create a PostgreSQL database and application user:

```sql
CREATE USER velmiq_app WITH PASSWORD 'replace_with_strong_db_password';
CREATE DATABASE velmiq_db OWNER velmiq_app;
```

> **Note on PostgreSQL Row-Level Security (RLS):** Migration `0003_enable_postgresql_rls` enables and forces RLS on tenant-owned tables. For PostgreSQL to enforce RLS policies at the database layer, connect the application using a non-superuser role without the `BYPASSRLS` attribute (for example, `velmiq_app`).

### 3. Configure Backend Environment

Copy `backend/.env.example` to `backend/.env` and set all required values:

```powershell
cd backend
copy .env.example .env
```

Required variables:
- `DATABASE_URL` (`postgresql+psycopg2://...`)
- `APP_SECRET_KEY` (cryptographically random string, minimum 32 characters)
- `FRONTEND_URL` (`http://localhost:5173`) and `BACKEND_URL` (`http://localhost:8000`)
- `SUPERADMIN_USERNAME`, `SUPERADMIN_EMAIL`, `SUPERADMIN_PASSWORD`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM_EMAIL` (and `SMTP_USERNAME` / `SMTP_PASSWORD` when authenticated SMTP is used)

Never commit `.env` files to version control.

### 4. Install Dependencies & Apply Migrations

```powershell
cd backend
python -m pip install -r requirements.txt
alembic upgrade head
```

### 5. Bootstrap Superadmin

Run the idempotent initialization CLI:

```powershell
cd backend
python -m app.cli.init_superadmin
```

- Repeated runs **do not** overwrite an existing Superadmin password.
- To perform controlled credential rotation from updated environment variables (which also revokes active Superadmin sessions), run:

```powershell
python -m app.cli.init_superadmin --rotate
```

### 6. Start Backend & Frontend

Backend (`http://localhost:8000`):

```powershell
cd backend
uvicorn app.main:app --reload --port 8000
```

Frontend (`http://localhost:5173`, proxying `/api` to `http://localhost:8000`):

```powershell
cd frontend
npm install
npm run dev
```

---

## Running with Docker Compose

1. Create `.env.docker` from [.env.docker.example](file:///c:/Gitlab/collage%20project/valmiq/.env.docker.example) and set `POSTGRES_ADMIN_PASSWORD` and `VELMIQ_DB_PASSWORD`.
2. Ensure `backend/.env` exists (copied from [backend/.env.example](file:///c:/Gitlab/collage%20project/valmiq/backend/.env.example)) with your `APP_SECRET_KEY`, `SUPERADMIN_*`, and `SMTP_*` values.
3. Start the full stack (PostgreSQL 16 + FastAPI + Nginx/React):

```powershell
docker compose --env-file .env.docker up --build -d
```

- The PostgreSQL container initializes the non-superuser `velmiq_app` role for Row-Level Security enforcement.
- The backend container automatically runs `alembic upgrade head` and `python -m app.cli.init_superadmin` on startup.
- Access the application at `http://localhost:5174` (Nginx serves the React SPA and proxies `/api/` to `backend:8000`; host port `5433` maps to PostgreSQL inside Docker to avoid conflicting with a local PostgreSQL instance on `5432`).

---

## Running Tests

From `backend/`:

```powershell
python -m pytest -v tests/
```

To verify the frontend production bundle from `frontend/`:

```powershell
npm run build
```

---

## Using Postman or API Clients

- Authenticated routes use the HTTP-only `velmiq_session` cookie set by `POST /api/auth/login` or `POST /api/auth/superadmin/login`.
- Every authenticated `POST`, `PUT`, `PATCH`, and `DELETE` request requires the `X-CSRF-Token` header matching the `csrf_token` returned in the login / `/api/auth/me` JSON response (and `velmiq_csrf` cookie).

---

## Security Architecture & Documented Limitations

### Implemented Controls

1. **Tenant Isolation**: Every organization-owned record includes `organization_id`. All protected routes resolve the tenant exclusively from the authenticated server-side session (`get_current_user` / `get_current_organization`) and ignore or reject untrusted tenant identifiers.
2. **PostgreSQL Row-Level Security**: Migration `0003` configures transaction-local `app.current_organization_id` RLS policies via SQLAlchemy `after_begin` hooks as defense-in-depth.
3. **Session & CSRF Protection**: Cryptographically random session and CSRF tokens are stored only as keyed HMAC-SHA256 digests in `user_sessions`. Session IDs rotate on authentication, sessions are revoked on logout/password reset/account deactivation/organization suspension, and `localStorage` is never used for credentials.
4. **Password & Token Hygiene**: Passwords use Argon2id (`argon2-cffi`). Invitation and password-reset tokens are single-use, time-limited, and stored hashed. Audit logs sanitize sensitive keys and never persist passwords, raw tokens, or session IDs.
5. **RBAC & Anti-Escalation**: Backend dependencies enforce `SUPERADMIN`, `ORGANIZATION_ADMIN`, `SUB_ADMIN`, and `EMPLOYEE` boundaries. Sub Admins cannot elevate roles, grant themselves permissions, or delegate permissions they do not possess.

### Remaining Limitations

1. **In-Memory Rate Limiter**: `SlidingWindowRateLimiter` stores request counters in process memory. In a multi-worker or multi-instance production deployment, rate limiting should also be enforced at the reverse proxy (e.g., Nginx) or backed by a shared store.
2. **Synchronous SMTP Dispatch**: Invitation and password-reset emails are sent synchronously during the HTTP request (per the requirement to avoid Redis/Celery infrastructure in Phase 1). High SMTP latency can delay API responses, though SMTP failures are caught gracefully and recorded as resendable `FAILED` deliveries.
3. **RLS Role Requirement**: If `DATABASE_URL` connects as a PostgreSQL `SUPERUSER` or `BYPASSRLS` role, PostgreSQL skips RLS evaluation. Production deployments must connect with a non-superuser role.
4. **Test Database Engine**: Automated unit/integration tests run against temporary SQLite databases for speed alongside Alembic PostgreSQL `--sql` DDL verification; running the suite against a live PostgreSQL instance is recommended before production deployment.
