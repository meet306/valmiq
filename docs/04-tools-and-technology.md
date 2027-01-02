## 4. Tools and Technology 

### 4.1 Technology Stack and Engineering Justification 

|Layer|Technology / Library|Justification & Trade-Off Analysis|
|---|---|---|
|Frontend UI|React 18.3 + Vite 6.0|Component-driven SPA with fast Hot Module<br>Replacement and clean code bundling. Requires<br>client route guards synchronized with server<br>RBAC verification.|
|Styling & Icons|Tailwind CSS 3.4 +<br>Lucide React|High-contrast utility-first styling ensures consistent<br>light enterprise aesthetics across desktop and<br>mobile viewports.|
|Routing & HTTP|React Router DOM 6.28<br>+ Axios 1.7|Role-guarded nested routes plus an Axios<br>interceptor enabling<br>withCredentials: true<br>and injecting<br>X-CSRF-Tokenon mutating<br>requests.|
|Backend API|Python 3.11 + FastAPI<br>0.141 + Pydantic 2.11|High-performance APIs with strict Pydantic<br>validation, automatic OpenAPI (<br>/docs )<br>generation, and dependency-injected RBAC<br>guards.|
|ORM & Migrations|SQLAlchemy 2.0 +<br>Alembic|Strongly typed ORM models paired with versioned<br>migrations (<br>0001 –<br>0007 ) ensuring deterministic<br>upgrades across SQLite tests and PostgreSQL.|
|Primary Database|PostgreSQL (25 Tables<br>+ Force RLS)|ACID transactions, foreign keys, JSON columns,<br>binary file storage<br>(<br>learning_materials.content_bytes ), and<br>database-enforced tenant isolation.|
|Password & Session|argon2-cffi+ HMAC-<br>SHA256|Memory-hard Argon2 hashing resists brute-force<br>attacks; server-side<br>user_sessionsstore<br>hashed tokens enabling instant revocation.|
|AI Coaching Engine|Groq LLM API +<br>Deterministic Fallback|Low-latency structured JSON coaching on missed<br>questions; validates returned IDs against real DB<br>records with offline fallback.|
|Transactional Email|Brevo HTTPS +<br>Resend/SMTP|HTTPS-based delivery ensures reliable invitation<br>and password-reset emails even when cloud<br>hosts block outbound SMTP ports.|
|Edge Proxy|Cloudflare Pages<br>Functions|Proxies<br>/api/*to Render and rewrites<br>Set-<br>Cookie attributes so session and CSRF cookies<br>stay strictly first-party.|
|Automated Testing|pytest+ FastAPI<br>TestClient|End-to-end integration tests verify auth, RLS<br>isolation, RBAC anti-escalation, grading rubrics,<br>and Groq gap analysis.|

### 4.2 Development Tools & Runtime Configuration 

- IDE & Version Control: Visual Studio Code / Antigravity, Git & GitHub ( main branch). 

- Containerization: Docker & Docker Compose ( postgres:16-alpine , Python 3.11 FastAPI container, Nginx SPA container). 

- CLI & Build Tooling: npm (Node.js), pip , alembic , pytest , npx wrangler pages deploy . 

##### Backend Environment Variables 

|Variable|Purpose|
|---|---|
|ENVIRONMENT, APP_NAME|Runtime mode (development / production) and platform title (Velmiq).|
|DATABASE_URL|PostgreSQL connection URI using non-superuser velmiq_app role so RLS executes.|
|APP_SECRET_KEY|High-entropy secret (>= 32 chars) for HMAC-SHA256 hashing of sessions and tokens.|
|FRONTEND_URL, BACKEND_URL|Canonical origins for CORS, cookie flags, and invitation email links.|
|SUPERADMIN_*|Bootstrap credentials idempotently ensured by init_superadmin at startup.|
|GROQ_API_KEY, GROQ_MODEL|Optional Groq API credentials (llama-3.3-70b-versatile default).|
|BREVO_API_KEY, RESEND_API_KEY, SMTP_*|Ordered email delivery configuration (Brevo HTTPS → Resend HTTPS → SMTP).|

### 4.3 Deployment Topology & Startup Lifecycle 

Backend ( https://velmiq-api.onrender.com ): Pushing to main triggers Render's backend/Dockerfile build. On boot, entrypoint.sh runs alembic upgrade head , init_superadmin , seed_platform , and launches uvicorn app.main:app . Frontend ( https://valmiq.pages.dev ): Built via npm run build into frontend/dist and deployed to Cloudflare Pages alongside the Edge Proxy in frontend/functions/api/[[path]].js .
