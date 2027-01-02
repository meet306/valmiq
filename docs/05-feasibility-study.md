## 5. Feasibility Study 

### 5.1 Technical Feasibility 

FastAPI, SQLAlchemy 2.0, PostgreSQL, and React 18 cleanly satisfy multi-tenant REST APIs, complex analytics aggregation, binary file storage, and responsive UI without microservice overhead. Native PostgreSQL FORCE ROW LEVEL SECURITY guarantees tenant isolation inside the database engine, while Groq's inference API avoids GPU hosting infrastructure with deterministic fallback continuity. 

### 5.2 Economic Feasibility 

All core frameworks are open-source with zero licensing cost. Cloudflare Pages hosts the React SPA and Edge proxy at zero cost for standard traffic; Render Web Service and managed PostgreSQL free/starter plans host the backend. Storing compact course PDFs/guides (up to 10 MB ) inside PostgreSQL eliminates separate paid object-storage buckets for small-to-medium organizations. 

### 5.3 Operational Feasibility 

Newly activated employees see a dynamic Step 1 → Step 2 → Step 3 flow tailored to their diagnostic status, while Organization Admins operate a unified 4-tab LMS Studio ( 1. Skills & Subjects , 2. Course & File Studio , 3. Universal & Exam Builder , 4. Library & Assignments ). Invitees activate accounts via one-click tokenized emails.

### 5.4 Project Schedule (14-Week Capstone Plan) 

|Weeks|Phase|Key Engineering Deliverables|
|---|---|---|
|1 – 2|Planning & Requirements|Domain research, 4-role RBAC specification, PostgreSQL<br>RLS design, UI wireframes|
|3 – 5|Core Auth & Multi-Tenancy|FastAPI setup, Alembic migrations, IAM, Invite & Reset<br>emails, sessions + CSRF|
|6 – 8|Curriculum & Grading|Competency catalog, 8 starter courses, 76 mixed<br>challenges, Skill Arena, Certificates|
|9 – 10|Analytics & Intelligence|Unassessed-truth metrics, snapshots, Org/Exec<br>dashboards, CSV export, Leaderboard|
|11 – 12|Dynamic LMS & Groq LLM|Custom skills, study file upload/download, universal tests,<br>groq_service.py|
|13 – 14|Testing & Cloud Release|Full<br>pytestsuite (33 tests), Cloudflare + Render<br>deployment, Report & PPT|

### 5.5 Legal, Ethical, and Privacy Compliance 

Passwords use Argon2id, tokens are stored strictly as SHA-256/HMAC digests, and admin actions are logged immutably in audit_logs . Exported CSVs sanitize leading formula characters ( = , + , - , @ ). Pass/fail scores ( 80%+ ) rely strictly on repeatable deterministic rubrics rather than stochastic LLM opinions. 

### 5.6 Risk Analysis & Mitigation Matrix 

|Risk|Severity|Implemented Mitigation|
|---|---|---|
|Cross-Tenant Data Leak|Critical|ENABLE+<br>FORCE ROW LEVEL SECURITYbound via<br>SET<br>LOCAL app.current_organization_idper transaction.|
|Cross-Origin Cookie<br>Rejection|High|Cloudflare Pages Functions proxy (<br>/api/* ) keeps frontend<br>requests and cookies strictly first-party.|
|Groq API Outage|Medium|15s HTTP timeout, deterministic fallback engine, and strict<br>DB ID whitelisting.|
|Privilege Escalation|High|Server-side<br>require_permissionguards plus anti-<br>escalation checks blocking self-modification.|
|Ephemeral File Loss|Medium|Study files persisted in PostgreSQL<br>learning_materials.content_bytes .|
|Metric Inflation|Medium|Unassessed employees remain<br>UNASSESSED(<br>null ); XP<br>never inflates<br>velmiq_score .|
