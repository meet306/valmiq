## 15. Security Architecture & Testing Verification 

### 15.1 Defense-in-Depth Security Controls 

|Control Layer|Implementation Mechanism|File Reference|
|---|---|---|
|Password Hashing|Argon2idvia<br>argon2-cffiwith strong validation<br>(minimum 8 chars including uppercase,<br>lowercase, number, and special character)|backend/app/core/sec<br>urity.py|
|Session & Token<br>Storage|Server-side<br>user_sessions ,<br>invitation_tokens , and<br>password_reset_tokensstore HMAC-SHA256 /<br>SHA-256 digests|backend/app/services<br>/auth_service.py|
|Cookie & CSRF<br>Protection|HttpOnly ,<br>SameSite=Lax ,<br>Secure(production)<br>session cookies + companion<br>velmiq_csrf<br>matched against<br>X-CSRF-Tokenheader|backend/app/core/csr<br>f.py ,<br>[[path]].js|
|Database Tenant<br>Isolation|PostgreSQL<br>ENABLE+<br>FORCE ROW LEVEL<br>SECURITYusing<br>SET LOCAL<br>app.current_organization_idunder<br>velmiq_app|backend/app/core/dat<br>abase.py ,migrations<br>0004&<br>0007|
|Anti-Escalation<br>RBAC|24 granular permissions blocking Sub-Admins<br>from editing self-permissions or assigning<br>unheld/Org-Admin privileges|backend/app/permissi<br>ons/rbac.py|
|Rate Limiting & Anti-<br>Enumeration|Sliding-window limiters on<br>/login(10/min),<br>/superadmin/login(8/min),<br>/forgot-password<br>(5/min),<br>/accept-invitation(10/min)|backend/app/core/rat<br>e_limit.py ,<br>routes/auth.py|
|CSV Formula<br>Injection Defense|Prefixes<br>'before leading<br>= ,<br>+ ,<br>- ,<br>@ ,<br>\t ,<br>\rin all analytics CSV exports|backend/app/services<br>/analytics_service.p<br>y|
|Protected<br>Destructive Ops|Superadmin platform reset requires both live<br>password verification and exact string<br>DELETE<br>ALL PLATFORM DATA|backend/app/routes/s<br>uperadmin.py|

### 15.2 Automated Verification Evidence ( pytest + Frontend Build) 

1. Authentication, Sessions & Token Lifecycles: Verified unified login org auto-detection, rate limiting enforcement, cookie issuance, X-CSRF-Token enforcement on mutations, single-use activation & password reset token consumption, and revocation of stale sessions on password change/reset. 

2. Multi-Tenant Isolation & RBAC Anti-Escalation: Verified Organization A users cannot access, list, download materials ( 404 ), or delete custom skills/courses belonging to Organization B. Verified Sub-Admins without required permissions receive 403 Forbidden .

3. Analytics Truth & Leaderboard Integrity ( tests/test_phase9_analytics.py ): Verified newly created unassessed employees retain assessment_status == "UNASSESSED" and velmiq_score is None even after earning Skill Arena XP, organization averages ignore unassessed employees, and leaderboard excludes admin roles. 

4. Dynamic Multi-Domain LMS, Study Files & Groq LLM Flow 

   - ( tests/test_phase10_dynamic_lms_groq.py ): Verified custom non-AI skills, base64 PDF upload/download byte integrity, multi-lesson course grading with rubric_groups , and both Groq LLM API and deterministic fallback execution. 

5. Production Build & Live Cloud Health Verification: vite build transformed 1,700 modules with exit code 0 , and live smoke checks against https://valmiq.pages.dev/ and https://velmiq-api.onrender.com/api/health returned HTTP 200 .
