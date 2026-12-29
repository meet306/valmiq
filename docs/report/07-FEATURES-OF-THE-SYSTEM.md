# 7. Features of the System

## 7.1 Employee Learning Portal

| Feature | Detailed Capability |
|---|---|
| **Flow-Ordered Workspace (`EmployeeShell`)** | Clean navigation ordered by learner progression: `Overview` → `Baseline & Exams` → `Video Courses` → `Certificates` → `Skill Arena` → `Team Leaderboard` → `Profile & Settings`. |
| **Smart Next-Step Banner** | Dynamically detects pending **Universal Entry Tests**, active skill gaps (`< 80%`), or mastery completion and surfaces one clear next action on login. |
| **Groq AI Skill-Gap & Study Plan Card** | Displays plain-English diagnostic coaching (`overall_summary`), priority gap badges (`HIGH` / `MEDIUM`), specific `gap_reason` referencing missed prompts, and 1-click links to recommended courses and certification exams. |
| **Interactive Exam Runner (`mcq`, `multi_select`, `typing`)** | Question navigator, progress indicator, multi-option checks, and live writing editor with snippet cards. Detailed rubric review reveals matched criteria, missing criteria, forbidden patterns, and model answers. |
| **5-Step Video & File Course Studio** | Guides learners through (1) YouTube/MP4 Video Briefing, (2) Reading Guide & Downloadable Study Files (`PDF`, `DOCX`, `PPTX`, `TXT`, `CSV`), (3) Examples & Case Study Lab, (4) Action Checklist & Copyable Template, and (5) Practical Skill Mastery Test (`60%+` pass). |
| **Printable Certificates & Badge Vault** | Passing any certification exam at `>= 80%` unlocks an official printable certificate (`VLM-...` ID, recipient, org name, score, date) plus Bronze/Silver/Gold/Platinum achievement badges. |
| **Skill Arena Practice Drills** | Six interactive 2-minute workplace challenges awarding up to `+25 XP` and daily streaks without distorting official `velmiq_score` averages. |
| **Unified Profile & Settings** | Single responsive page combining account details, organization metadata, and password update with zero wasted viewport whitespace. |

## 7.2 Organization Admin & Sub-Admin LMS Studio

| Feature | Detailed Capability |
|---|---|
| **1. Skills & Subjects Catalog** | Add custom competencies in any domain (`ENGINEERING`, `CLOUD`, `SECURITY`, `DATA`, `SALES`, `LEADERSHIP`, `GENERAL`) or manage alongside the 8 starter AI skills; custom skills propagate automatically to courses, tests, AI prompts, and analytics CSVs. |
| **2. Multi-Lesson Course & File Studio** | Upload study files directly into PostgreSQL, combine YouTube/MP4 video lessons and rich text reading lessons, build mixed `mcq`/`multi_select`/`typing` quizzes, and auto-assign to all employees on publish. |
| **3. Universal Test & Certification Exam Builder** | Create **Universal Entry Tests** (`is_universal = true`) assigned to every employee for holistic Groq AI gap detection, OR single-skill **Certification Exams** (`target_competency_key`, configurable pass threshold `80%`). |
| **4. Bulk Assignment & Starter Sync** | 1-click **Assign All** or targeted employee assignment per course/exam, plus 1-click seeding/refreshing of Velmiq's 8 starter AI courses and 8 assessments (76 challenges). |
| **Tenant IAM, Departments & Sub-Admin RBAC** | Invite employees and Sub-Admins via tokenized emails, organize teams by department, activate/deactivate accounts, and configure 25 granular permissions with real-time audit logging. |
| **Organization & Executive Analytics** | Track department benchmarks, pre- vs. post-training score improvement deltas, top skill gaps across custom and starter subjects, individual employee drill-downs, and CSV exports. |

## 7.3 Superadmin Features

| Feature | Detailed Capability |
|---|---|
| **Tenant Provisioning & Auto-Seeding** | Create organizations (`POST /api/superadmin/organizations`) which immediately invites the initial Organization Admin and seeds the 8-competency starter catalog. |
| **Organization Lifecycle Oversight** | Suspend, activate, or deactivate organizations cleanly; review cross-tenant summary metrics (`organizations`, active learners, total assessments). |
| **Platform Audit & Safeguarded Reset** | Inspect platform-wide security logs (`audit_logs`) or trigger an emergency reset gated behind password re-verification + explicit confirmation phrase (`DELETE ALL PLATFORM DATA`). |

## 7.4 Shared Platform Security & Architectural Features

- **Public Interactive Landing Page (`/`):** High-contrast light editorial page with a bespoke geometric SVG `VelmiqLogo`, live interactive `HeroWorkbench`, runnable `DiagnosticSimulatorSection`, competency matrix, and role portal showcase.
- **PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`):** Database-enforced multi-tenant isolation bound per transaction.
- **First-Party Session Cookies & CSRF Defense:** `HttpOnly` HMAC-hashed cookies + double-submit `X-CSRF-Token` headers proxied cleanly across Cloudflare Pages.
- **Rate Limiting & Anti-Enumeration:** Login, forgot-password, and invitation endpoints apply sliding-window rate limits and uniform non-enumerating messages.
