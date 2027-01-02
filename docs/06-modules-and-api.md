## 6. Modules of the System 

Velmiq's backend API in backend/app/routes/ is organized into 10 modular FastAPI routers under /api . Every authenticated endpoint resolves sessions via HttpOnly cookies, validates X-CSRF-Token on mutations, checks RBAC permissions, and binds PostgreSQL RLS per transaction. 

### 6.1 Module Catalogue 

|Module Router|Prefix|Primary Purpose|
|---|---|---|
|Health|/api/health|Service & PostgreSQL liveness probe|
|Auth|/api/auth|Unified login, logout, session identity, invitation activation,<br>password reset & change|
|Superadmin|/api/superadmin|Multi-tenant org provisioning, suspend/activate, platform<br>stats & safeguarded reset|
|Organizations|/api/organization|Tenant self-profile view/update & Organization Overview<br>dashboard stats|
|Departments|/api/departments|Create, list, edit, and deactivate/delete organizational<br>departments|
|Users & Sub-<br>Admins|/api/users ,<br>/subadmins|Employee & Sub-Admin onboarding, editing, status toggles &<br>RBAC delegation|
|Invitations|/api/invitations|Resend tokenized onboarding email invitations|
|Permissions|/api/permissions|List system permission catalog & caller's effective permission set|
|Learning & LMS|/api/learning|Custom skills, study file vault, courses, tests, deterministic<br>grading, Groq AI, Arena & Leaderboard|
|Analytics & Audits|/api/analytics , /audit-logs|Personal, Org & Executive intelligence, drill-downs, CSV export & immutable audit logs|

### 6.2 Key REST API Endpoint Inventory 

|Method|Endpoint Path|Purpose|Access|
|---|---|---|---|
|POST|/api/auth/login|Authenticate user & set<br>HttpOnly cookies|Public|
|POST|/api/auth/accept-invitation|Set Argon2 password, activate &<br>auto-assign tests|Public|
|POST|/api/auth/forgot-password|Request non-enumerating<br>password reset email|Public|
|POST|/api/superadmin/organizations|Provision org, invite Admin & seed<br>8-skill catalog|Superadmin|
|POST|/api/superadmin/platform-reset|Reset protected by password +<br>phrase confirmation|Superadmin|
|GET/POST|/api/departments|List or create organization departments|department.*|
|GET/POST|/api/users|Paginated employee directory & invite creation|employee.*|
|PUT|/api/subadmins/{id}/permissions|Replace delegated permissions<br>(anti-escalation)|subadmin.update|
|GET/POST|/api/learning/competencies|Manage starter + custom domain competencies|training.manage|
|POST|/api/learning/materials|Upload PDF/DOCX/PPTX/CSV<br>(<=10 MB) to DB|training.manage|
|GET|/api/learning/materials/{id}/download|Stream authenticated file bytes<br>(RLS enforced)|Org User|
|POST|/api/learning/assessments|Author Universal or Certification<br>exams|assessment.manage|
|POST|/api/learning/modules|Create multi-lesson video/reading<br>course|training.manage|
|POST|/api/learning/seed-curriculum|Sync 8 starter courses + 8<br>assessments|Manage|
|POST|/api/learning/attempts/{id}/submit|Grade deterministically, run Groq<br>AI & enroll|Employee|
|POST|/api/learning/my-modules/{id}/quiz|Grade course mastery quiz<br>(>=60% pass)|Employee|
|GET|/api/learning/leaderboard|Ranked XP leaderboard<br>(Employees only)|Org User|
|GET|/api/analytics/organization|Org readiness, gaps, dept stats &<br>ROI|reports.view|
|GET|/api/analytics/executive|Executive pre/post training ROI<br>scorecard|reports.executive|
|GET|/api/analytics/export|Formula-sanitized CSV download + audit entry|reports.export|
|GET|/api/audit-logs|Paginated immutable audit trail|Admin / SA|
