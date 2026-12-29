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

> **Note for Final PDF Submission:** Capture live screenshots from `https://valmiq.pages.dev` and save them under `docs/report/images/screens/` matching the filenames below so every Figure renders directly inside the final report.

### 12.2.1 Public Interface

#### Landing Page (`/`)
- **Role:** Public Visitor
- **Purpose & Elements:** Top navigation bar with `VelmiqLogo`, hero call-to-action, interactive `HeroWorkbench` showing live gap detection preview, interactive `DiagnosticSimulatorSection`, competency overview, and role portal showcase.
- **Validation & States:** Responsive breakpoints from mobile (`375px`) to full-width desktop (`1440px+`), zero horizontal overflow.

![Figure 12.1: Public Landing Page — Hero & Interactive Workbench](images/screens/fig12_01_landing.png)  
*Figure 12.1: Public Landing Page (`/`).*

#### Sign-In & Activation Pages (`/login`, `/accept-invitation`, `/reset-password`)
- **Role:** Public / Invited User
- **Purpose & Elements:** Unified credential login (email or `employee_id`), remember-me toggle, forgot-password flow, and tokenized invitation password setup requiring uppercase, lowercase, digit, and special character rules.
- **Validation & States:** Rate limiting feedback (`429`), invalid token notices, inline field validation.

![Figure 12.2: Unified Sign-In Page](images/screens/fig12_02_login.png)  
*Figure 12.2: Unified Login Screen (`/login`).*

---

### 12.2.2 Employee Portal Flow (Step-by-Step Guided UX)

#### Employee Overview (`/employee`)
- **Role:** Employee
- **Purpose & Elements:** Priority Next-Step Banner (surfaces pending Universal Tests or top gap skill), 4 KPI tiles (`Velmiq Score`, `Skills Ready`, `Certificates`, `Practice XP`), 3-Step roadmap cards, **Personalized Skill-Gap & Study Plan** card (`Analyzed by Velmiq AI Coach (Groq)` with direct course & exam links), and Dynamic Competency Grid covering all starter + custom skills.
- **Related APIs:** `GET /api/analytics/employee/me`, `GET /api/learning/my-modules`, `GET /api/learning/my-assessments`.

![Figure 12.3: Employee Overview with Groq AI Skill-Gap & Study Plan](images/screens/fig12_03_employee_overview.png)  
*Figure 12.3: Employee Overview Dashboard (`/employee`).*

#### Baseline & Certification Exams (`/employee/assessments`)
- **Role:** Employee
- **Purpose & Elements:** Step 1 **Universal Entry Diagnostics**, filterable **Certification Exams** (`80%+` goal), interactive Exam Runner supporting **Single Choice (`mcq`)**, **Select Multiple (`multi_select`)**, and **Hands-On Writing Tests (`typing`)**, plus Attempt Review displaying the Groq AI Skill-Gap report alongside rubric feedback (`matched_criteria`, `missing_criteria`, `forbidden_hits`, `sample_answer`).
- **Related APIs:** `/api/learning/my-assessments`, `/assessments/{id}/start`, `/attempts/{id}/submit`, `/attempts/{id}/review`.

![Figure 12.4: Interactive Assessment Runner — Writing & Scenario Test](images/screens/fig12_04_exam_runner.png)  
*Figure 12.4: Interactive Exam Runner (`/employee/assessments`).*

![Figure 12.5: Attempt Review with Groq AI Gap Diagnosis & Rubric Feedback](images/screens/fig12_05_ai_gap_review.png)  
*Figure 12.5: Groq AI Skill-Gap Diagnosis & Question Rubric Review.*

#### Video Courses & Downloadable Study Materials (`/employee/courses`)
- **Role:** Employee
- **Purpose & Elements:** Filter tabs (`All`, `Priority Gaps`, `Completed`), course cards with dynamic thumbnails and attached file counts, and a 5-step Course Studio (`1. Video Briefing` with YouTube/MP4 playback, `2. Reading Guide & Downloadable Study Materials`, `3. Examples & Case Study`, `4. Action Checklist & Template`, `5. Skill Mastery Test`).
- **Related APIs:** `/api/learning/my-modules`, `/lessons/{id}/complete`, `/quiz`, `/api/learning/materials/{id}/download`.

![Figure 12.6: 5-Step Course Studio — Video, Reading & Study Files](images/screens/fig12_06_course_studio.png)  
*Figure 12.6: Course Studio with Video Player & Downloadable Study Files (`/employee/courses`).*

#### Certificates & Badges (`/employee/certificates`), Skill Arena (`/employee/arena`), Leaderboard (`/employee/leaderboard`), Profile (`/employee/profile`)
- **Role:** Employee
- **Purpose & Elements:** Earned printable certificates (`CertificateModal` with `VLM-...` certificate ID and browser print support), Badge Vault across Platinum/Gold/Silver/Bronze tiers, 6 interactive 2-minute drills, Employee-only ranked podium, and single-page responsive Profile & Password Management.
- **Related APIs:** `/api/learning/games/record`, `/api/learning/leaderboard`, `/api/users/me`, `/api/auth/change-password`.

![Figure 12.7: Printable Certificate & Badge Vault](images/screens/fig12_07_certificates.png)  
*Figure 12.7: Certificates & Badge Vault (`/employee/certificates`).*

![Figure 12.8: Employee Skill Arena & Team Leaderboard](images/screens/fig12_08_arena_leaderboard.png)  
*Figure 12.8: Skill Arena & Employee-Only Leaderboard.*

![Figure 12.9: Unified Profile & Security Settings](images/screens/fig12_09_employee_profile.png)  
*Figure 12.9: Unified Employee Profile & Password Page (`/employee/profile`).*

---

### 12.2.3 Organization Admin & Sub-Admin Interface

#### Learning Management Studio (`/org/learning` / `/subadmin/learning`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Summary KPI strip (`Skills Catalog`, `Courses`, `Tests & Exams`, `Study Files`), 1-click Starter Curriculum Sync, and 4 interactive tabs:
  1. `1. Skills & Subjects`: Create/delete custom domain competencies.
  2. `2. Course & File Studio`: Upload study PDFs/notes (`FileReader` base64 → PostgreSQL), add Video & Reading lessons, author `mcq`/`multi_select`/`typing` mastery quizzes, publish & auto-assign.
  3. `3. Universal & Exam Builder`: Author **Universal Entry Tests** or **Certification Exams** with mixed question rubrics.
  4. `4. Library & Assignments`: Targeted employee multi-select, 1-click `Assign All`, file downloads, and item management.
- **Related APIs:** `/api/learning/competencies`, `/api/learning/materials`, `/api/learning/modules`, `/api/learning/assessments`.

![Figure 12.10: Org Admin 4-Tab Learning Management Studio](images/screens/fig12_10_org_lms_studio.png)  
*Figure 12.10: Organization Admin Learning Management Studio (`/org/learning`).*

#### Organization & Executive Intelligence (`/org/analytics`, `/org/executive`, `/org/employees/:id/performance`)
- **Role:** Organization Admin / Sub Admin (`reports.view`, `reports.executive`, `reports.export`)
- **Purpose & Elements:** Aggregate Velmiq Score across assessed workforce, unassessed employee counter, dynamic competency bar chart covering starter + custom skills, department comparisons, pre/post training effectiveness delta, individual drill-downs, and CSV download trigger.
- **Related APIs:** `/api/analytics/organization`, `/api/analytics/executive`, `/api/analytics/employees/{id}`, `/api/analytics/export`.

![Figure 12.11: Organization Intelligence & Analytics Dashboard](images/screens/fig12_11_org_analytics.png)  
*Figure 12.11: Organization Intelligence & Competency Analytics (`/org/analytics`).*

#### Team, Sub-Admin Permissions & Departments (`/org/employees`, `/org/subadmins/:id/permissions`, `/org/departments`, `/org/audit-logs`)
- **Role:** Organization Admin / Permitted Sub Admin
- **Purpose & Elements:** Employee creation & activation controls, Sub-Admin 24-permission delegation checklist, department CRUD cards, and filterable tenant audit log table.

![Figure 12.12: Sub-Admin RBAC Permission Delegation Matrix](images/screens/fig12_12_subadmin_permissions.png)  
*Figure 12.12: Sub-Admin Granular Permission Matrix (`/org/subadmins/:id/permissions`).*

---

### 12.2.4 Superadmin Interface (`/superadmin`)

- **Role:** `SUPERADMIN`
- **Purpose & Elements:** Platform overview metrics, Create Organization workflow (with initial Org Admin + 8-skill auto-seeder), organization status suspension/activation controls, cross-tenant Audit Logs viewer, and Safeguarded Platform Reset modal.
- **Related APIs:** `/api/superadmin/*`, `/api/analytics/platform`, `/api/audit-logs`.

![Figure 12.13: Superadmin Organizations Console](images/screens/fig12_13_superadmin_orgs.png)  
*Figure 12.13: Superadmin Platform & Organizations Console (`/superadmin`).*
