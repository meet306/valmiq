## 2. Project Definition 

### 2.1 Problem Statement 

Organizations training teams in technical, security, compliance, and AI-enabled workflows face four recurring systemic problems:

1. Untargeted "Playlist" Training: Conventional training portals require every employee to watch the same course sequence without first measuring what they already know, causing low engagement and wasted engineering hours. 

2. Shallow Multiple-Choice Evaluations: Traditional quizzes test recall rather than applied competence—they cannot confirm whether an employee can spot a leaked API secret in a log, draft a constrained prompt, or review a risky automated refund workflow. 

3. False & Distorted Readiness Metrics: Many LMS dashboards mix casual gamification XP with mastery scores, count unassessed employees as 0% in organization averages, or mix administrators onto employee leaderboards, hiding true departmental skill gaps. 

4. Weak Multi-Tenant Isolation & Ephemeral File Loss: Small-team applications frequently omit database-level tenant boundaries or write uploaded PDFs to local container disks that vanish upon cloud redeployment. 

Proposed Solution: Velmiq addresses every one of these gaps by pairing deterministic rubric-based skills diagnostics with a domain-agnostic LMS Studio, Groq LLM gap diagnosis & study coaching, PostgreSQL Row-Level Security (RLS) across all tenant tables, and PostgreSQL-backed downloadable study materials, leading learners through a clear closed loop: Universal Diagnostic → Skill-Gap Analysis → Guided Courses & Files → 80%+ Certification. 

### 2.2 Objectives 

1. Enforce Strict Multi-Tenant Security: Isolate every organization's users, assessments, responses, study files, and analytics using PostgreSQL ENABLE + FORCE ROW LEVEL SECURITY bound per transaction alongside server-side HMAC sessions and CSRF protection. 

2. Deliver Granular Anti-Escalation RBAC: Support four clear system tiers ( SUPERADMIN , ORGANIZATION_ADMIN , delegated SUB_ADMIN with 24 granular permissions, and EMPLOYEE ) while 

preventing privilege escalation. 

3. Measure Applied Skills Deterministically: Combine scenario choice ( mcq ), multi-select ( multi_select ), and free-text practical tasks ( typing ) graded against explicit keyword rubrics and forbidden patterns ( >= 80% certification gate). 

4. Personalize Remediation via Hybrid Groq AI: Use llama-3.3-70b-versatile via the Groq Chat Completions API (backed by a zero-dependency deterministic engine) to inspect missed questions, explain skill gaps, recommend exact org courses/exams, and auto-enroll employees. 

5. Support Unlimited Custom Domains: Allow Organization Admins to define custom skills in any discipline, upload study documents ( PDF , TXT , MD , DOCX , PPTX , CSV ), build video/text lessons, and publish Universal Tests or Certification Exams. 

6. Maintain Metric Integrity & Gamified Engagement: Keep participation XP, streaks, and badges strictly separate from competency readiness ( velmiq_score ), never invent scores for unassessed employees, and exclude non-employee accounts from team leaderboards.

### 2.3 Scope 

##### In Scope 

- Public product landing page with interactive diagnostic simulator, competency overview, and role portal showcase ( / ). 

- Secure invitation-based onboarding, password reset, self-service profile & password management, and single-page login with organization auto-discovery. 

- Superadmin platform administration (tenant lifecycle management, platform analytics, audit logs, and multi-factor platform reset). 

- Organization Admin & Sub-Admin LMS Studio (custom skills/subjects catalog, file vault upload/download, multi-lesson course builder, Universal Entry Test builder, Certification Exam builder, targeted or org-wide bulk assignments, and 8-skill starter AI curriculum seeding). 

- Organization Intelligence, Executive Intelligence, per-employee drill-downs, activity feeds, and sanitized CSV analytics export. 

- Employee Portal flow: Overview dashboard with Groq AI Study Plan, Baseline & Certification Exam center with rubric feedback, 5-step Video & File Course Studio, Printable Certificates ( VLM-... ) & Badge Vault, 2-minute Skill Arena practice drills, and Employee-only Leaderboard. 

##### Out of Scope 

- Native iOS/Android mobile binaries (the platform is a responsive web application accessible on desktop and mobile browsers). 

- Custom LLM pre-training or fine-tuning (Velmiq consumes Groq inference APIs for diagnostic coaching while maintaining 100% deterministic grading). 

- Paid e-commerce billing/payment gateways or live SCORM 1.2 legacy zip ingestion. 

### 2.4 Assumptions and Constraints 

- Organizations and employees access Velmiq via modern desktop or mobile browsers with HTTPS connectivity. 

- Production deployment relies on PostgreSQL (with a non-superuser role velmiq_app so FORCE ROW LEVEL SECURITY executes on queries) and transactional email delivery via Brevo HTTPS API (or Resend/SMTP fallback). 

- Live Groq LLM recommendations require a valid GROQ_API_KEY ; when absent or unreachable, Velmiq falls back seamlessly to its deterministic gap analysis engine without blocking test submission. 

- Uploaded study materials are capped at 10 MB per file in the backend ( 8 MB prompt in UI) to maintain fast PostgreSQL blob persistence and download throughput.

### 2.5 Deliverables 

1. Complete full-stack source code ( backend/ FastAPI service + frontend/ React Vite SPA + Cloudflare Proxy Function). 

2. Alembic relational schema migrations ( 0001 through 0007 ) with Row-Level Security enforcement across 25 PostgreSQL tables. 

3. Automated backend test suite ( pytest , 33 passing integration & security tests) and production frontend bundle ( vite build ). 

4. Live cloud deployment ( https://valmiq.pages.dev frontend + https://velmiq-api.onrender.com API) and GitHub repository ( https://github.com/meet306/valmiq ). 

5. Complete Capstone Project – I documentation report, UML diagrams, Data Dictionary, Presentation materials, and signed College Certificate ( Certificate.pdf ). 

## 3. Project Profile 

|Attribute|Project Details|
|---|---|
|Project Title|VELMIQ: AI Skills Assessment & Development Platform|
|Project Type|Capstone Project – I|
|Programme|Master of Computer Applications (MCA), Semester – I|
|Domain|Enterprise EdTech, Competency Assessment, Personalized LMS & Skill<br>Analytics|
|Platform|Multi-Tenant Responsive Web Application|
|Team (Group 08)|Patel Heer Hiteshbhai (<br>202600719010102 ); Mujavadiya Shreya Kuldeep<br>(<br>202600719010090 ); Patel Meet Rajendrabhai (<br>202600719010103 );<br>Sisodiya Adityarajsinh Sajjansinh (<br>202600719010113 ); Suthar Rudra<br>Narendrabhai (<br>202600719010117 )|
|Internal Guide|Ms. Krupa Shah|
|Project Coordinator|Dr. Devarshi Mehta|
|Head, PG Programme|Dr. Harshal Arolkar|
|Faculty|Faculty of Computer Applications & Information Technology (FCAIT)|
|Institution|GLS University, Ahmedabad – 380 006, Gujarat, India|
|Academic Year|2026–2027 (Certificate Date: January 8, 2027)|
|Duration|14 Weeks|
|Frontend Stack|React<br>18.3.1 , Vite<br>6.0.11 , Tailwind CSS<br>3.4.17 , React Router DOM<br>6.28.0 , Axios<br>1.7.9 , Lucide React<br>0.468.0|
|Backend Stack|Python<br>3.11 , FastAPI<br>0.141+ , Uvicorn, SQLAlchemy<br>2.0 , Alembic,<br>Pydantic<br>2.11 ,<br>argon2-cffi ,<br>pytest+<br>httpx|
|Database & Security|PostgreSQL<br>16+(25 relational tables),<br>ENABLE+<br>FORCE ROW LEVEL<br>SECURITY(<br>velmiq_appnon-superuser role), HMAC-SHA256 Sessions,<br>HttpOnlyCookies + Double-Submit CSRF|
|AI & External Services|Groq Chat Completions API (<br>llama-3.3-70b-versatilewith<br>deterministic rubric fallback), Brevo HTTPS Email API (with Resend &<br>SMTP fallbacks)|
|Cloud Hosting|Frontend & Same-Origin<br>/api/*Proxy onCloudflare Pages<br>(<br>https://valmiq.pages.dev ); Backend & PostgreSQL onRender<br>(<br>https://velmiq-api.onrender.com )|
|Source Code Repository|https://github.com/meet306/valmiq|
