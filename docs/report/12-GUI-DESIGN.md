# 12. GUI Design

Velmiq enforces a high-contrast light enterprise visual design (`#FFFFFF` surfaces on `#F8FAFC` slate canvas, `#0F172A` headings, `#2563EB` primary accent) paired with responsive navigation across desktop and mobile viewports and the bespoke geometric `VelmiqLogo`.

## 12.1 Complete Screen & Route Inventory

| Role Scope | Route Path | React Screen Component | Primary Function |
|---|---|---|---|
| **Public** | `/` | `LandingPage` | Marketing overview, interactive HeroWorkbench, live Diagnostic Simulator, 8-competency matrix & Role Portals |
| **Public** | `/login` | `LoginPage` | Organization auto-discovery + unified sign-in form |
| **Public** | `/forgot-password` | `ForgotPasswordPage` | Non-enumerating email password reset request |
| **Public** | `/reset-password` | `ResetPasswordPage` | Tokenized new password setup |
| **Public** | `/accept-invitation` | `AcceptInvitationPage` | First-time employee/admin onboarding password activation |
| **Superadmin** | `/superadmin` | `SuperadminOverviewPage` | Platform KPIs, active org counts & system summary |
| **Superadmin** | `/superadmin/organizations` | `OrganizationsListPage` | Searchable organization directory |
| **Superadmin** | `/superadmin/organizations/new` | `CreateOrganizationPage` | Provision new tenant org + initial Org Admin + auto-seed |
| **Superadmin** | `/superadmin/organizations/:id` | `OrganizationDetailPage` | Edit org metadata & suspend/activate tenant status |
| **Superadmin** | `/superadmin/activity`, `/superadmin/audit-logs` | `SuperadminAuditLogsPage` | Platform-wide security & operational audit trail |
| **Superadmin** | `/superadmin/settings` | `SuperadminSettingsPage` | Safeguarded multi-factor platform reset & Superadmin settings |
| **Org Admin / Sub Admin** | `/org`, `/subadmin` | `OrgOverviewPage` / `SubadminOverviewPage` | Tenant readiness overview & permission-filtered navigation |
| **Org Admin / Sub Admin** | `/org/analytics`, `/subadmin/analytics` | `OrgAnalyticsPage` | Org readiness score, dynamic competency distribution, gaps & department chart |
| **Org Admin / Sub Admin** | `/org/executive`, `/subadmin/executive` | `ExecutiveIntelligencePage` | C-suite ROI pre/post training delta & department risk ranking |
| **Org Admin / Sub Admin** | `/org/learning`, `/subadmin/learning` | `LearningManagementPage` | **4-Tab LMS Studio**: Skills Catalog, Course & File Studio, Universal & Exam Builder, Library & Assign |
| **Org Admin / Sub Admin** | `/org/employees`, `/subadmin/employees` | `EmployeesPage` | Employee table, department filter & status toggles |
| **Org Admin / Sub Admin** | `/org/employees/new`, `/subadmin/employees/new` | `AddEmployeePage` | Invite employee + trigger tokenized activation email |
| **Org Admin / Sub Admin** | `/org/employees/:id/performance`, `/subadmin/employees/:id/performance` | `EmployeePerformanceDetailPage` | Individual learner drill-down analytics & snapshots |
| **Org Admin / Sub Admin** | `/org/subadmins`, `/subadmin/subadmins` | `SubAdminsPage` | Delegated Sub-Admin directory |
| **Org Admin / Sub Admin** | `/org/subadmins/new`, `/subadmin/subadmins/new` | `AddSubAdminPage` | Invite new Sub-Admin with initial permissions |
| **Org Admin / Sub Admin** | `/org/subadmins/:id/permissions`, `/subadmin/subadmins/:id/permissions` | `ManagePermissionsPage` | Check-grid management of 24 RBAC permissions |
| **Org Admin / Sub Admin** | `/org/departments`, `/subadmin/departments` | `DepartmentsPage` | Department CRUD & member assignment |
| **Org Admin / Sub Admin** | `/org/details`, `/subadmin/details` | `OrganizationDetailsPage` | Tenant profile details & contact settings |
| **Org Admin** | `/org/audit-logs` | `OrgAuditLogsPage` | Tenant-scoped immutable audit log viewer |
| **Org Admin / Sub Admin** | `/org/settings`, `/subadmin/settings` | `OrgSettingsPage` | Account & password settings |
| **Employee** | `/employee` | `EmployeeOverviewPage` | Dynamic Next-Step Banner, 4 KPI tiles, 3-Step cards, **Groq AI Study Plan**, Dynamic Skill Grid |
| **Employee** | `/employee/assessments` | `EmployeeAssessmentsPage` | Universal Entry Tests, Certification Exams (`80%+`), Exam Runner & Groq AI Attempt Review |
| **Employee** | `/employee/courses` | `EmployeeCoursesPage` | 5-Step Studio: YouTube/MP4 Video, Reading & **Downloadable Study Files**, Case Study, Checklist & Mastery Test |
| **Employee** | `/employee/certificates` | `EmployeeCertificatesPage` | Earned `80%+` Printable Certificates (`VLM-...`) & Badge Vault |
| **Employee** | `/employee/arena` | `EmployeeArenaPage` | 6 Interactive 2-minute Practice Challenges (`+25 XP`) |
| **Employee** | `/employee/leaderboard` | `EmployeeLeaderboardPage` | Ranked Podium & Table (employees only) |
| **Employee** | `/employee/profile` | `EmployeeProfilePage` | Unified responsive Profile, Org Metadata & Password update |

---

## 12.2 Screen Specifications & Visual Evidence Slots

> All 18 live Full-HD screenshots captured from `https://valmiq.pages.dev` are stored in `docs/screen/` and embedded directly below.

### 12.2.1 Public Interface

#### Landing Page (`/`)
- **Role:** Public Visitor
- **Purpose & Elements:** Top navigation bar with `VelmiqLogo`, hero call-to-action, interactive `HeroWorkbench` showing live gap detection preview, interactive `DiagnosticSimulatorSection`, competency overview, and role portal showcase.
- **Validation & States:** Responsive breakpoints from mobile (`375px`) to full-width desktop (`1440px+`), zero horizontal overflow.

![Figure 12.1: Public Landing Page — Hero & Interactive Workbench](../screen/01_landing_page.png)  
*Figure 12.1: Public Landing Page (`/`).*

#### Sign-In & Activation Pages (`/login`, `/accept-invitation`, `/reset-password`)
- **Role:** Public / Invited User
- **Purpose & Elements:** Unified credential login (email or `employee_id`), remember-me toggle, forgot-password flow, and tokenized invitation password setup requiring uppercase, lowercase, digit, and special character rules.
- **Validation & States:** Rate limiting feedback (`429`), invalid token notices, inline field validation.

![Figure 12.2: Unified Sign-In Page](../screen/02_login_page.png)  
*Figure 12.2: Unified Login Screen (`/login`).*

---

### 12.2.2 Employee Portal Flow (Step-by-Step Guided UX)

#### Employee Overview (`/employee`)
- **Role:** Employee
- **Purpose & Elements:** Priority Next-Step Banner (surfaces pending Universal Tests or top gap skill), 4 KPI tiles (`Velmiq Score`, `Skills Ready`, `Certificates`, `Practice XP`), 3-Step roadmap cards, **Personalized Skill-Gap & Study Plan** card (`Analyzed by Velmiq AI Coach (Groq)` with direct course & exam links), and Dynamic Competency Grid covering all starter + custom skills.
- **Related APIs:** `GET /api/analytics/employee/me`, `GET /api/learning/my-modules`, `GET /api/learning/my-assessments`.

![Figure 12.3: Employee Overview with Groq AI Skill-Gap & Study Plan](../screen/03_employee_overview.png)  
*Figure 12.3: Employee Overview Dashboard (`/employee`).*

#### Baseline & Certification Exams (`/employee/assessments`)
- **Role:** Employee
- **Purpose & Elements:** Step 1 **Universal Entry Diagnostics**, filterable **Certification Exams** (`80%+` goal), interactive Exam Runner supporting **Single Choice (`mcq`)**, **Select Multiple (`multi_select`)**, and **Hands-On Writing Tests (`typing`)**, plus Attempt Review displaying the Groq AI Skill-Gap report alongside rubric feedback (`matched_criteria`, `missing_criteria`, `forbidden_hits`, `sample_answer`).
- **Related APIs:** `/api/learning/my-assessments`, `/assessments/{id}/start`, `/attempts/{id}/submit`, `/attempts/{id}/review`.

![Figure 12.4: Baseline & Certification Exams Hub](../screen/04_employee_assessments.png)  
*Figure 12.4: Baseline & Certification Exams (`/employee/assessments`).*

![Figure 12.5: Attempt Review with Writing Rubric Breakdown & Strong Answer Example](../screen/05_employee_attempt_review.png)  
*Figure 12.5: Groq AI Skill-Gap Diagnosis & Question Rubric Review.*

#### Video Courses & Downloadable Study Materials (`/employee/courses`)
- **Role:** Employee
- **Purpose & Elements:** Filter tabs (`All`, `Priority Gaps`, `Completed`), course cards with dynamic thumbnails and attached file counts, and a 5-step Course Studio (`1. Video Briefing` with YouTube/MP4 playback, `2. Reading Guide & Downloadable Study Materials`, `3. Examples & Case Study`, `4. Action Checklist & Template`, `5. Skill Mastery Test`).
- **Related APIs:** `/api/learning/my-modules`, `/lessons/{id}/complete`, `/quiz`, `/api/learning/materials/{id}/download`.

![Figure 12.6: Video Courses Catalog — Priority Gaps First](../screen/06_employee_courses_catalog.png)  
*Figure 12.6: Video Courses & Skill Tests Catalog (`/employee/courses`).*

![Figure 12.7: 5-Step Course Studio — Video Lesson Player](../screen/07_employee_course_video_player.png)  
*Figure 12.7: Course Studio Video Lesson Briefing (`/employee/courses`).*

#### Certificates & Badges (`/employee/certificates`), Skill Arena (`/employee/arena`), Leaderboard (`/employee/leaderboard`), Profile (`/employee/profile`)
- **Role:** Employee
- **Purpose & Elements:** Earned printable certificates (`CertificateModal` with `VLM-...` certificate ID and browser print support), Badge Vault across Platinum/Gold/Silver/Bronze tiers, 6 interactive 2-minute drills, Employee-only ranked podium, and single-page responsive Profile & Password Management.
- **Related APIs:** `/api/learning/games/record`, `/api/learning/leaderboard`, `/api/users/me`, `/api/auth/change-password`.

![Figure 12.8: Printable Certificate & Badge Vault](../screen/08_employee_certificates.png)  
*Figure 12.8: Certificates & Badge Vault (`/employee/certificates`).*

![Figure 12.9: Employee Skill Arena Drills](../screen/09_employee_skill_arena.png)  
*Figure 12.9: Quick 2-Minute Practice Challenges (`/employee/arena`).*

![Figure 12.10: Employee-Only Team Leaderboard](../screen/10_employee_leaderboard.png)  
*Figure 12.10: Team Leaderboard (`/employee/leaderboard`).*

![Figure 12.11: Unified Profile & Security Settings](../screen/11_employee_profile.png)  
*Figure 12.11: Unified Employee Profile & Password Page (`/employee/profile`).*

---

### 12.2.3 Organization Admin & Sub-Admin Interface

#### Organization Overview (`/org`) & Add Employee (`/org/employees/new`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Tenant summary metrics (employees, pending invites, Sub Admins, departments), plus onboarding form generating single-use tokenized email invitations.
- **Related APIs:** `GET /api/organization/dashboard`, `POST /api/users`.

![Figure 12.12: Organization Overview Dashboard](../screen/12_org_overview.png)  
*Figure 12.12: Organization Overview (`/org`).*

![Figure 12.15: Add Employee & Dispatch Email Invite](../screen/15_org_add_employee.png)  
*Figure 12.15: Add Employee Form (`/org/employees/new`).*

#### Learning Management Studio (`/org/learning` / `/subadmin/learning`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Summary KPI strip (`Skills Catalog`, `Courses`, `Tests & Exams`, `Study Files`), 1-click Starter Curriculum Sync, and 4 interactive tabs:
  1. `1. Skills & Subjects`: Create/delete custom domain competencies.
  2. `2. Course & File Studio`: Upload study PDFs/notes (`FileReader` base64 → PostgreSQL), add Video & Reading lessons, author `mcq`/`multi_select`/`typing` mastery quizzes, publish & auto-assign.
  3. `3. Universal & Exam Builder`: Author **Universal Entry Tests** or **Certification Exams** with mixed question rubrics.
  4. `4. Library & Assignments`: Targeted employee multi-select, 1-click `Assign All`, file downloads, and item management.
- **Related APIs:** `/api/learning/competencies`, `/api/learning/materials`, `/api/learning/modules`, `/api/learning/assessments`.

![Figure 12.13: Org Admin 4-Tab Learning Management Studio](../screen/13_org_lms_studio.png)  
*Figure 12.13: Organization Admin Learning Management Studio (`/org/learning`).*

#### Organization & Executive Intelligence (`/org/analytics`, `/org/executive`, `/org/employees/:id/performance`)
- **Role:** Organization Admin / Sub Admin (`reports.view`, `reports.executive`, `reports.export`)
- **Purpose & Elements:** Aggregate Velmiq Score across assessed workforce, unassessed employee counter, dynamic competency bar chart covering starter + custom skills, department comparisons, pre/post training effectiveness delta, individual drill-downs, and CSV download trigger.
- **Related APIs:** `/api/analytics/organization`, `/api/analytics/executive`, `/api/analytics/employees/{id}`, `/api/analytics/export`.

![Figure 12.14: Organization Intelligence & Analytics Dashboard](../screen/14_org_analytics.png)  
*Figure 12.14: Organization Intelligence & Competency Analytics (`/org/analytics`).*

#### Team, Sub-Admin Permissions & Departments (`/org/employees`, `/org/subadmins/new`, `/org/departments`, `/org/audit-logs`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Employee creation & activation controls, Sub-Admin 24-permission delegation checklist, department CRUD cards, and filterable tenant audit log table.

![Figure 12.16: Sub-Admin RBAC Permission Delegation Matrix](../screen/16_org_subadmin_permissions.png)  
*Figure 12.16: Sub-Admin Onboarding & Granular Permission Matrix (`/org/subadmins/new`).*

---

### 12.2.4 Superadmin Interface (`/superadmin`)

- **Role:** `SUPERADMIN`
- **Purpose & Elements:** Platform overview metrics, Create Organization workflow (with initial Org Admin + 8-skill auto-seeder), organization status suspension/activation controls, cross-tenant Audit Logs viewer, and Safeguarded Platform Reset modal.
- **Related APIs:** `/api/superadmin/*`, `/api/analytics/platform`, `/api/audit-logs`.

![Figure 12.17: Superadmin Platform Overview Console](../screen/17_superadmin_overview.png)  
*Figure 12.17: Superadmin Platform Overview Console (`/superadmin`).*

![Figure 12.18: Superadmin Create Organization Form](../screen/18_superadmin_create_org.png)  
*Figure 12.18: Superadmin Create Organization & Invite Admin (`/superadmin/organizations/new`).*
