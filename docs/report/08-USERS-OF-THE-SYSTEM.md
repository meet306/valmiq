# 8. Users of the System

Velmiq enforces a strict four-tier organizational hierarchy modeled in the `roles`, `permissions`, `users`, and `user_permissions` tables and guarded on every API request in `backend/app/permissions/rbac.py`.

## 8.1 System Roles Overview

| Role Constant | Tenant Scope | Primary Responsibilities | Entry Workspace |
|---|---|---|---|
| **`SUPERADMIN`** | Global (`organization_id IS NULL`) | Creates, edits, suspends, activates, and audits tenant organizations; reviews cross-platform metrics; performs multi-factor platform reset. Cannot masquerade inside tenant employee learning routes without a tenant user account. | `/superadmin` |
| **`ORGANIZATION_ADMIN`** | Single Organization (`organization_id`) | Full tenant owner: manages departments, invites Employees & Sub Admins, delegates 24 granular permissions, authors custom skills/courses/files/tests in LMS Studio, tracks analytics, exports CSVs, and views tenant audit logs. | `/org` |
| **`SUB_ADMIN`** | Single Organization (`organization_id`) | Delegated manager/L&D lead whose accessible sidebar items, frontend routes (`ProtectedRoute`), and API endpoints are dynamically determined by their granted rows in `user_permissions`. | `/subadmin` |
| **`EMPLOYEE`** | Single Organization (`organization_id`) | Learner end-user: activates email invite, takes Universal Diagnostics and Certification Exams, completes courses & downloadable study materials, earns `80%+` certificates & XP badges, competes on the employee-only leaderboard. | `/employee` |

---

## 8.2 Granular RBAC Permission Catalog (24 Permissions Across 7 Groups)

| Group | Permission Key | Description |
|---|---|---|
| **EMPLOYEE** | `employee.view` | View organization employee directory & profiles |
| **EMPLOYEE** | `employee.create` | Invite new employee accounts |
| **EMPLOYEE** | `employee.update` | Edit employee department, designation & metadata |
| **EMPLOYEE** | `employee.activate` | Reactivate deactivated employee accounts |
| **EMPLOYEE** | `employee.deactivate` | Suspend/deactivate employee accounts |
| **SUB_ADMIN** | `subadmin.view` | View Sub-Admin directory and assigned permissions |
| **SUB_ADMIN** | `subadmin.create` | Create new delegated Sub-Admin accounts |
| **SUB_ADMIN** | `subadmin.update` | Modify Sub-Admin profiles and delegated permissions |
| **SUB_ADMIN** | `subadmin.deactivate` | Deactivate Sub-Admin accounts |
| **DEPARTMENT** | `department.view` | View organization departments |
| **DEPARTMENT** | `department.create` | Create new departments |
| **DEPARTMENT** | `department.update` | Update department details |
| **DEPARTMENT** | `department.delete` | Delete unused departments |
| **REPORTS** | `reports.view` | View Organization Intelligence & activity feeds |
| **REPORTS** | `reports.export` | Download CSV analytics reports |
| **REPORTS** | `reports.executive` | View Executive Readiness & ROI scorecards |
| **ASSESSMENT** | `assessment.view` | View org diagnostics & certification exams |
| **ASSESSMENT** | `assessment.assign` | Assign assessments to individual or all employees |
| **ASSESSMENT** | `assessment.manage` | Create/delete skills, universal tests & certification exams |
| **TRAINING** | `training.view` | View org courses and study materials |
| **TRAINING** | `training.assign` | Assign courses to individual or all employees |
| **TRAINING** | `training.manage` | Create/delete skills, upload files & author courses |
| **ORGANIZATION** | `organization.view` | View organization profile details |
| **ORGANIZATION** | `organization.update` | Update permitted organization profile settings |

---

## 8.3 Role Action & Anti-Escalation Matrix

| System Capability | Superadmin | Organization Admin | Sub Admin | Employee |
|---|---|---|---|---|
| Provision / Suspend Organizations | Yes | No | No | No |
| Platform Reset (`DELETE ALL PLATFORM DATA`) | Yes | No | No | No |
| Manage Org Profile & Departments | No | Yes | Only if `department.*` / `organization.*` granted | No |
| Invite Employees & Sub Admins | Org Admin only (initial) | Yes | Only if `employee.create` / `subadmin.create` granted | No |
| Modify Own Permissions or Elevate to Org Admin | N/A | N/A | **Explicitly Blocked (Anti-Escalation)** | No |
| Author Skills, Courses, Files & Universal Tests | No | Yes | Only if `training.manage` / `assessment.manage` granted | No |
| View Executive ROI & CSV Export | Platform summary only | Yes | Only if `reports.executive` / `reports.export` granted | No |
| Take Tests, Courses, Earn Certificates & Arena XP | No | No | No | Yes |
| Appear on Team Leaderboard | Excluded | Excluded | Excluded | **Yes (Employees Only)** |

### Built-In Anti-Escalation Safeguards
In `backend/app/permissions/rbac.py` and `user_service.py`:
- A `SUB_ADMIN` holding `subadmin.update` **cannot modify their own** permission set (`403 Forbidden`).
- A `SUB_ADMIN` **cannot grant a permission they do not themselves hold**.
- No tenant user can self-assign `ORGANIZATION_ADMIN` or cross tenant boundaries (`organization_id` immutable and verified against PostgreSQL RLS).
