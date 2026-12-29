# 15. Security Architecture & Testing Verification

This supplementary engineering chapter documents Velmiq's security defense-in-depth controls and verified automated testing evidence for academic evaluation.

## 15.1 Defense-in-Depth Security Controls

| Control Layer | Implementation Mechanism | File Reference |
|---|---|---|
| **Password Hashing** | **Argon2id** via `argon2-cffi` with strong validation (minimum 8 chars including uppercase, lowercase, number, and special character) | `backend/app/core/security.py` |
| **Session & Token Storage** | Server-side `user_sessions`, `invitation_tokens`, and `password_reset_tokens` store HMAC-SHA256 / SHA-256 digests rather than raw secret strings | `backend/app/services/auth_service.py` |
| **Cookie & CSRF Protection** | `HttpOnly`, `SameSite=Lax`, `Secure` (production) session cookies + companion `velmiq_csrf` cookie matched against `X-CSRF-Token` header on all state-changing calls | `backend/app/core/csrf.py`, `frontend/functions/api/[[path]].js` |
| **Database Tenant Isolation** | PostgreSQL `ENABLE` + `FORCE ROW LEVEL SECURITY` using `SET LOCAL app.current_organization_id` under non-superuser role `velmiq_app` | `backend/app/core/database.py`, `migrations/0004` & `0007` |
| **Anti-Escalation RBAC** | 24 granular permissions with checks blocking Sub-Admins from editing self-permissions or assigning unheld/Org-Admin privileges | `backend/app/permissions/rbac.py` |
| **Rate Limiting & Anti-Enumeration** | Sliding-window rate limiters on `/login` (10/min), `/superadmin/login` (8/min), `/forgot-password` (5/min), `/accept-invitation` (10/min); uniform responses | `backend/app/core/rate_limit.py`, `routes/auth.py` |
| **CSV Formula Injection Defense** | Prefixes `'` before leading `=`, `+`, `-`, `@`, `\t`, `\r` in all analytics CSV exports | `backend/app/services/analytics_service.py` |
| **Protected Destructive Ops** | Superadmin platform reset requires both live password verification and exact confirmation string `DELETE ALL PLATFORM DATA` | `backend/app/routes/superadmin.py` |

---

## 15.2 Automated Verification Evidence (`pytest` + Frontend Build)

Every phase of Velmiq is backed by automated API & integration test suites executed via `pytest -q` (`33 passed, 0 failed`):

### Core Verification Coverage

1. **Authentication, Sessions & Token Lifecycles:**
   - Verified unified login org auto-detection, rate limiting enforcement, cookie issuance, `X-CSRF-Token` enforcement on mutations, single-use activation & password reset token consumption, and revocation of stale sessions on password change/reset.
2. **Multi-Tenant Isolation & RBAC Anti-Escalation:**
   - Verified Organization A users cannot access, list, download materials (`404`), or delete custom skills/courses belonging to Organization B.
   - Verified Sub-Admins without `reports.executive`, `reports.export`, or `training.manage` receive `403 Forbidden`, and Sub-Admins holding `subadmin.update` are blocked from escalating their own privileges.
3. **Analytics Truth & Leaderboard Integrity (`tests/test_phase9_analytics.py`):**
   - Verified newly created unassessed employees retain `assessment_status == "UNASSESSED"` and `velmiq_score is None` even after earning Skill Arena XP.
   - Verified organization averages ignore unassessed employees (`no 0% imputation`).
   - Verified `GET /api/learning/leaderboard` excludes `ORGANIZATION_ADMIN` and `SUB_ADMIN` users.
   - Verified `POST /api/superadmin/organizations` auto-seeds 8 courses and 8 assessments (76 mixed questions) and newly activated employees receive automatic curriculum assignments.
4. **Dynamic Multi-Domain LMS, Study Files & Groq LLM Flow (`tests/test_phase10_dynamic_lms_groq.py`):**
   - Verified creation & deletion of custom non-AI skills (`cloud_security`, `python_automation`).
   - Verified base64 PDF upload (`learning_materials`), exact byte integrity on `/api/learning/materials/{id}/download`, and cross-tenant download isolation (`404`).
   - Verified multi-lesson custom course (`video` + `reading` + linked PDF + `typing` quiz) grading with `rubric_groups`.
   - Verified Universal Entry Diagnostic (`is_universal=True`) submission triggers both **Groq LLM API (`provider == "groq"`)** (via mocked HTTP JSON response) and **deterministic fallback (`provider == "deterministic"`)**, auto-enrolling matching gap courses & certification exams (`recommended_module_id`, `recommended_assessment_id`) and appearing dynamically in `/api/analytics/organization` and `/api/analytics/export`.
5. **Production Build & Live Cloud Health Verification:**
   - `frontend/npm run build`: `vite build` transformed `1,700` modules with exit code `0`.
   - Live smoke checks against `https://valmiq.pages.dev/` and `https://velmiq-api.onrender.com/api/health` returned HTTP `200` with `{"status":"ok","database":"connected","service":"velmiq"}`.
