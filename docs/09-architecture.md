## 9. Architecture Diagram 

### 9.1 Layered Production Architecture 

Velmiq separates presentation, edge proxy routing, application/AI orchestration, and multi-tenant relational persistence across four distinct layers. 

```text
  +---------------------------------------------------------------------------------+
  | 1. CLIENT LAYER (Browser / Mobile Web)                                          |
  |    React 18.3 + Vite 6 + Tailwind CSS 3.4 SPA                                   |
  |    Axios (withCredentials: true + X-CSRF-Token Interceptor)                     |
  +----------------------------------------+----------------------------------------+
                                           | HTTPS SPA Load & Same-Origin /api/*
                                           v
  +---------------------------------------------------------------------------------+
  | 2. EDGE DELIVERY & COOKIE PROXY (Cloudflare Pages — valmiq.pages.dev)           |
  |    Static CDN Assets | functions/api/[[path]].js                                |
  |    Proxies /api/* -> Render & strips Cookie Domain for First-Party HttpOnly     |
  +----------------------------------------+----------------------------------------+
                                           | Server-to-Server HTTPS
                                           v
  +---------------------------------------------------------------------------------+
  | 3. APPLICATION & AI ORCHESTRATION (Render Docker — Python 3.11 / FastAPI)       |
  |    10 Routers | Argon2id + HMAC Session + CSRF + Anti-Escalation RBAC Guards    |
  |    Deterministic Rubric Grading | Groq LLM (llama-3.3-70b-versatile)+Fallback |
  |    Brevo HTTPS -> Resend -> SMTP Email Delivery Service                         |
  +----------------------------------------+----------------------------------------+
                                           | SET LOCAL app.current_organization_id
                                           v
  +---------------------------------------------------------------------------------+
  | 4. DATABASE & TENANT ISOLATION (PostgreSQL 16+ — Non-Superuser: velmiq_app)     |
  |    25 Relational Tables (ENABLE + FORCE ROW LEVEL SECURITY)                     |
  |    IAM | Custom Skills | Study File BLOBs | Tests | Courses | Audit Logs        |
  +---------------------------------------------------------------------------------+
```

Figure 9.1: Velmiq Layered Production System Architecture & Same-Origin Proxy Flow.

### 9.2 Architectural Decision Matrix 

|Decision|Chosen Approach|Rationale & Trade-Off|
|---|---|---|
|Session Storage|HttpOnlyHMAC cookies +<br>CSRF|Enables instant revocation unlike stateless<br>localStorage JWTs; uses edge proxy in split<br>hosting.|
|Tenant Isolation|PostgreSQL<br>FORCE RLS|Stronger than application-only<br>WHERE<br>filters; requires non-superuser DB role.|
|Grading vs. AI|Deterministic rubric + Groq<br>coaching|Eliminates LLM scoring bias while delivering<br>rich natural-language gap guidance.|
|Study Materials|PostgreSQL<br>LargeBinary|No external bucket dependency or<br>container restart loss; bounded to 10 MB<br>per file.|
|Leaderboard|Strictly<br>UserRole.EMPLOYEE|Prevents admin operational tests from<br>skewing learner rankings.|
