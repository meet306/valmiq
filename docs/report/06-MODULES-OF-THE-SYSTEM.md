# 6. Modules of the System

Velmiq's backend API in `backend/app/routes/` is cleanly organized into **10 modular FastAPI routers** under the `/api` namespace. Every authenticated endpoint resolves the caller's session via `HttpOnly` cookies, enforces `X-CSRF-Token` validation on state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`), verifies granular RBAC permissions, and binds PostgreSQL Row-Level Security (`organization_id`) per transaction.

## 6.1 Module Catalogue

| Module Router | Prefix | Primary Purpose | Core Database Tables Touched |
|---|---|---|---|
| **Health** | `/api/health` | Service & PostgreSQL liveness probe | *(Database `SELECT 1`)* |
| **Auth** | `/api/auth` | Unified login, Superadmin login, logout, session identity (`/me`), invitation activation, password reset & password change | `users`, `organizations`, `user_sessions`, `invitation_tokens`, `password_reset_tokens`, `audit_logs` |
| **Superadmin** | `/api/superadmin` | Multi-tenant organization provisioning, detail view, suspend/activate, platform stats & multi-factor platform reset | `organizations`, `users`, `roles`, `invitation_tokens`, `audit_logs` |
| **Organizations** | `/api/organization` | Tenant self-profile view/update & Organization Overview dashboard stats | `organizations`, `users`, `departments`, `user_sessions`, `audit_logs` |
| **Departments** | `/api/departments` | Create, list, edit, and deactivate/delete organizational departments | `departments`, `users`, `audit_logs` |
| **Users & Sub-Admins** | `/api/users`, `/api/subadmins` | Employee & Sub-Admin onboarding, editing, activation/deactivation, and delegated permission management | `users`, `user_permissions`, `permissions`, `invitation_tokens`, `audit_logs` |
| **Invitations** | `/api/invitations` | Resend tokenized onboarding email invitations | `invitation_tokens`, `users`, `organizations`, `audit_logs` |
| **Permissions** | `/api/permissions` | List system permission catalog (25 permissions) & caller's effective permission set | `permissions`, `user_permissions` |
| **Learning & LMS Studio** | `/api/learning` | Custom skills, study file vault (`materials`), multi-lesson courses, Universal/Cert assessments, deterministic grading, Groq AI gap diagnosis, Skill Arena & Leaderboard | `organization_competencies`, `learning_materials`, `training_modules`, `module_assignments`, `assessments`, `assessment_questions`, `assessment_assignments`, `assessment_attempts`, `assessment_responses`, `game_attempts`, `learning_recommendations`, `employee_gamification_profiles`, `employee_badges` |
| **Analytics & Reports** | `/api/analytics` | Personal employee analytics, Org Intelligence, Executive Intelligence, employee drill-downs, activity feed, sanitized CSV export & platform metrics | `employee_skill_snapshots`, `assessment_attempts`, `assessment_responses`, `module_assignments`, `game_attempts`, `learning_recommendations`, `employee_activities`, `employee_badges`, `employee_gamification_profiles` |
| **Audit Logs** | `/api/audit-logs` | Paginated, filterable immutable audit trails for Superadmin & Org Admin | `audit_logs` |

---

## 6.2 Detailed API Endpoint Specifications

### 6.2.1 Authentication Module (`/api/auth`)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/auth/organizations` | List active organizations for optional org selection at login | Public |
| `POST` | `/api/auth/login` | Authenticate Employee, Sub Admin, Org Admin, or Superadmin (rate limited 10/min) and set `HttpOnly` cookies | Public |
| `POST` | `/api/auth/superadmin/login` | Dedicated Superadmin login (rate limited 8/min) | Public |
| `POST` | `/api/auth/logout` | Revoke active `user_sessions` record and clear cookies | Authenticated |
| `GET` | `/api/auth/me` | Return current authenticated user profile, organization & resolved permissions | Authenticated |
| `GET` | `/api/auth/invitation/verify` | Validate onboarding invitation token before password setup | Public |
| `POST` | `/api/auth/accept-invitation` | Set initial Argon2 password, activate account, auto-assign org universal curriculum | Public |
| `POST` | `/api/auth/forgot-password` | Request password reset email without user enumeration | Public |
| `GET` | `/api/auth/reset-password/verify` | Validate reset token status | Public |
| `POST` | `/api/auth/reset-password` | Set new password and revoke prior active sessions | Public |
| `POST` | `/api/auth/change-password` | Change password inside authenticated session after verifying current password | Authenticated |

### 6.2.2 Superadmin Module (`/api/superadmin`)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/superadmin/dashboard` | Retrieve platform-wide organization, user & audit counts | `SUPERADMIN` |
| `GET` | `/api/superadmin/organizations` | Paginated/filterable organization directory | `SUPERADMIN` |
| `POST` | `/api/superadmin/organizations` | Create new organization, initial Organization Admin, email invite, and seed 8-skill starter catalog | `SUPERADMIN` |
| `GET` | `/api/superadmin/organizations/{org_id}` | View single organization summary and member counts | `SUPERADMIN` |
| `PATCH` | `/api/superadmin/organizations/{org_id}` | Update organization metadata (`name`, `official_email`, `contact_number`, `address`) | `SUPERADMIN` |
| `PATCH` | `/api/superadmin/organizations/{org_id}/status` | Activate, suspend, or deactivate an organization | `SUPERADMIN` |
| `POST` | `/api/superadmin/platform-reset` | Protected reset requiring password + confirmation string `DELETE ALL PLATFORM DATA` | `SUPERADMIN` |

### 6.2.3 Organization, Departments, Users, Sub-Admins & Permissions
| Method | Endpoint | Purpose | Required Role / Permission |
|---|---|---|---|
| `GET` | `/api/organization` | View authenticated organization details | `organization.view` / Org Admin |
| `PATCH` | `/api/organization` | Update organization contact/address metadata | `organization.update` / Org Admin |
| `GET` | `/api/organization/dashboard` | Retrieve workspace KPIs (users, departments, pending invites) | Org Admin / Sub Admin |
| `GET` | `/api/departments` | List organization departments | `department.view` |
| `POST` | `/api/departments` | Create a new department | `department.create` |
| `PATCH` | `/api/departments/{department_id}` | Rename/update department or toggle status | `department.update` |
| `DELETE` | `/api/departments/{department_id}` | Remove/deactivate unused department | `department.delete` |
| `GET` | `/api/users/me` | Fetch own profile details | Authenticated |
| `PATCH` | `/api/users/me` | Update own `full_name` and `designation` | Authenticated |
| `GET` | `/api/users` | Paginated directory of employees (`role=EMPLOYEE`) | `employee.view` |
| `POST` | `/api/users` | Create employee and dispatch email invitation | `employee.create` |
| `GET` | `/api/users/{user_id}` | View specific employee record | `employee.view` |
| `PATCH` | `/api/users/{user_id}` | Update employee name, ID, department, or designation | `employee.update` |
| `PATCH` | `/api/users/{user_id}/status` | Activate or deactivate employee (`ACTIVE` / `INACTIVE`) | `employee.activate` / `employee.deactivate` |
| `GET` | `/api/subadmins` | List delegated Sub Admins | `subadmin.view` |
| `POST` | `/api/subadmins` | Create Sub Admin with initial granted permissions | `subadmin.create` |
| `GET` | `/api/subadmins/{user_id}/permissions` | Inspect granted permissions of a Sub Admin | `subadmin.view` |
| `PUT` | `/api/subadmins/{user_id}/permissions` | Replace Sub Admin permissions (subject to anti-escalation checks) | `subadmin.update` |
| `POST` | `/api/invitations/{invitation_id}/resend` | Re-issue and email a fresh onboarding link | `employee.create` / Org Admin |
| `GET` | `/api/permissions` | Return full catalog of 25 granular permissions grouped by domain | Authenticated Org Admin/Sub Admin |
| `GET` | `/api/permissions/me` | Return caller's effective permission strings | Authenticated |

### 6.2.4 Dynamic LMS Studio, Groq Gap Engine & Employee Learning (`/api/learning`)
| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| `GET` | `/api/learning/competencies` | List combined 8 starter skills + org custom competencies (`organization_competencies`) | Authenticated Org User |
| `POST` | `/api/learning/competencies` | Create custom skill/subject in any workplace domain | `training.manage` / `assessment.manage` |
| `DELETE` | `/api/learning/competencies/{comp_key}` | Soft-delete/remove custom competency | `training.manage` / `assessment.manage` |
| `GET` | `/api/learning/materials` | List uploaded study files (optionally filtered by `module_id`) | `training.view` |
| `POST` | `/api/learning/materials` | Upload PDF/TXT/MD/DOCX/PPTX/CSV study file (`content_base64`, `<= 10 MB`) to PostgreSQL | `training.manage` |
| `GET` | `/api/learning/materials/{material_id}/download` | Stream authenticated file bytes with `Content-Disposition` | Authenticated Org User (RLS enforced) |
| `DELETE` | `/api/learning/materials/{material_id}` | Delete uploaded study material | `training.manage` |
| `GET` | `/api/learning/assessments` | List org assessments (`is_universal`, `target_competency_key`, question count) | `assessment.view` |
| `POST` | `/api/learning/assessments` | Author Universal Diagnostic or Certification Exam with mixed `mcq`/`multi_select`/`typing` questions | `assessment.manage` |
| `POST` | `/api/learning/assessments/{assessment_id}/assign` | Assign assessment to selected employee UUIDs | `assessment.assign` |
| `POST` | `/api/learning/assessments/{assessment_id}/assign-all` | Assign assessment to all currently active employees | `assessment.assign` |
| `DELETE` | `/api/learning/assessments/{assessment_id}` | Delete assessment inside organization | `assessment.manage` |
| `GET` | `/api/learning/modules` | List org training courses + attached materials | `training.view` |
| `POST` | `/api/learning/modules` | Create multi-lesson course (`video` + `reading` lessons, `quiz_questions`, `material_ids`, `assign_to_all_employees`) | `training.manage` |
| `POST` | `/api/learning/modules/{module_id}/assign` | Assign course to selected employee UUIDs | `training.assign` |
| `POST` | `/api/learning/modules/{module_id}/assign-all` | Assign course to all active employees | `training.assign` |
| `DELETE` | `/api/learning/modules/{module_id}` | Delete course inside organization | `training.manage` |
| `POST` | `/api/learning/seed-curriculum` | Idempotently sync 8 starter AI courses + Universal Baseline + 7 Cert Exams | `assessment.manage` & `training.manage` |
| `GET` | `/api/learning/my-assessments` | List employee's assigned tests, questions (without answer keys), and latest attempt scores | Employee |
| `POST` | `/api/learning/assessments/{assessment_id}/start` | Start or retake an assigned assessment (`attempt_number` incremented) | Employee |
| `POST` | `/api/learning/attempts/{attempt_id}/submit` | Deterministically grade submission, invoke **Groq LLM gap diagnosis + fallback**, auto-enroll gap courses/exams, save snapshot, return full review | Employee |
| `GET` | `/api/learning/attempts/{attempt_id}/review` | Retrieve question-by-question review, rubric feedback, certificate ID (`VLM-...`), and AI gap analysis | Employee |
| `GET` | `/api/learning/my-modules` | Retrieve assigned courses with lessons, attached downloadable materials, and mastery quiz schema | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/start` | Mark course `IN_PROGRESS` | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/lessons/{lesson_id}/complete` | Complete individual lesson, award `+15 XP`, update progress bar | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/quiz` | Grade course mastery quiz (`mcq`/`multi_select`/`typing`); `>= 60%` marks course `COMPLETED`, awards course XP & badges | Employee |
| `POST` | `/api/learning/my-modules/{assignment_id}/complete` | Direct completion endpoint updating progress & resolving recommendations | Employee |
| `POST` | `/api/learning/games/record` | Record 2-minute Skill Arena practice drill accuracy and award XP | Employee |
| `GET` | `/api/learning/leaderboard` | Ranked XP & competency leaderboard (**strictly filtered to `role = EMPLOYEE`**) | Authenticated Org User |
| `PATCH` | `/api/learning/recommendations/{recommendation_id}` | Update recommendation status (`ACTIVE`, `COMPLETED`, `DISMISSED`) | Employee |

### 6.2.5 Analytics & Audit Modules (`/api/analytics`, `/api/audit-logs`)
| Method | Endpoint | Purpose | Required Role / Permission |
|---|---|---|---|
| `GET` | `/api/analytics/employee/me` | Complete learner readiness metrics, competencies, `latest_ai_analysis`, recommendations, XP/badges & history | Authenticated User |
| `GET` | `/api/analytics/organization` | Org readiness averages, competency distribution, dynamic skill gaps, department comparisons, training effectiveness | `reports.view` |
| `GET` | `/api/analytics/executive` | Executive scorecard (workforce readiness, assessed coverage, training ROI pre/post delta, top & at-risk departments) | `reports.executive` / `reports.view` |
| `GET` | `/api/analytics/employees/{user_id}` | Admin drill-down analytics for any single employee | `reports.view` + `employee.view` |
| `GET` | `/api/analytics/activity` | Filterable employee learning activity feed | `reports.view` |
| `GET` | `/api/analytics/export` | Formula-sanitized CSV download (individual or department-aggregate) + audit log entry | `reports.export` |
| `GET` | `/api/analytics/platform` | Aggregate Superadmin platform readiness & adoption report | `SUPERADMIN` |
| `GET` | `/api/audit-logs` | Paginated audit trail scoped to tenant (or global for Superadmin) | `SUPERADMIN` / Org Admin |
