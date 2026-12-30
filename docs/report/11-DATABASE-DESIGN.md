# 11. Database Design

## 11.1 Storage Architecture & Row-Level Security (RLS)

Velmiq uses **PostgreSQL (`16+`)** managed via **SQLAlchemy 2.0** and **Alembic** migrations (`0001` through `0007`), comprising **25 normalized relational tables**. Unlike document-only or application-filtered databases, Velmiq enforces strict multi-tenant data isolation directly in PostgreSQL:

1. **Tenant Key:** Every organization-scoped table carries a non-null `organization_id` foreign key referencing `organizations.id` (`ON DELETE CASCADE`).
2. **`ENABLE` + `FORCE ROW LEVEL SECURITY`:** Migrations `0004` and `0007` activate `FORCE ROW LEVEL SECURITY` on tenant tables so even table owners cannot accidentally bypass isolation when queries run under the non-superuser application role **`velmiq_app`**.
3. **Per-Transaction Binding:** At the start of authenticated requests (`backend/app/core/database.py`), PostgreSQL executes `SET LOCAL app.current_organization_id = '<uuid>'`, restricting every `SELECT`, `INSERT`, `UPDATE`, and `DELETE` strictly to rows owned by that organization.

![Velmiq 25-Table Relational ER Schema](../diagram/07_velmiq_er_diagram.png)  
*Figure 11.1: Complete 25-Table Velmiq PostgreSQL Relational Schema & Force RLS Architecture.*

```mermaid
erDiagram
  organizations ||--o{ departments : has
  organizations ||--o{ users : employs
  organizations ||--o{ organization_competencies : defines
  organizations ||--o{ assessments : owns
  organizations ||--o{ training_modules : owns
  organizations ||--o{ learning_materials : stores
  organizations ||--o{ audit_logs : logs

  roles ||--o{ users : assigns
  users ||--o{ user_permissions : holds
  permissions ||--o{ user_permissions : referenced_by
  users ||--o{ user_sessions : authenticates
  users ||--o{ invitation_tokens : invited_via
  users ||--o{ password_reset_tokens : resets_via

  training_modules ||--o{ learning_materials : attaches
  training_modules ||--o{ module_assignments : assigned_via
  users ||--o{ module_assignments : completes

  assessments ||--o{ assessment_questions : contains
  assessments ||--o{ assessment_assignments : assigned_via
  assessments ||--o{ assessment_attempts : attempts
  assessment_attempts ||--o{ assessment_responses : records
  assessment_attempts ||--o| employee_skill_snapshots : snapshots

  users ||--o{ game_attempts : plays
  users ||--|| employee_gamification_profiles : tracks_xp
  users ||--o{ employee_badges : unlocks
  users ||--o{ learning_recommendations : receives
  users ||--o{ employee_activities : timeline
```
*Figure 11.1: Complete 25-Table Velmiq Entity-Relationship Model.*

---

## 11.2 Complete Data Dictionary (25 Relational Tables)

### A. Identity, Tenant & RBAC Tables (8 Tables)

#### 1. `organizations`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID / CHAR(32) | PK, Not Null | Unique tenant identifier |
| `name` | VARCHAR(255) | Not Null | Organization display name |
| `organization_code` | VARCHAR(64) | Unique, Not Null | Short tenant identifier code (e.g., `INFOP`, `APEX`) |
| `official_email` | VARCHAR(255) | Not Null | Official organization email |
| `contact_number` | VARCHAR(50) | Nullable | Optional phone contact |
| `address` | TEXT | Nullable | Optional office address |
| `status` | VARCHAR(32) | Not Null | `ACTIVE`, `SUSPENDED`, or `INACTIVE` |
| `created_at` | DATETIME | Not Null | Creation timestamp (UTC) |
| `updated_at` | DATETIME | Not Null | Last modification timestamp (UTC) |

#### 2. `departments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Unique department ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Tenant foreign key |
| `name` | VARCHAR(150) | Not Null | Department name (unique within org) |
| `description` | TEXT | Nullable | Department summary |
| `is_active` | BOOLEAN | Not Null | Active flag |
| `created_at`, `updated_at` | DATETIME | Not Null | Audit timestamps |

#### 3. `roles`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Role ID |
| `name` | VARCHAR(50) | Unique, Not Null | `SUPERADMIN`, `ORGANIZATION_ADMIN`, `SUB_ADMIN`, `EMPLOYEE` |
| `description` | VARCHAR(255) | Not Null | Role purpose summary |
| `is_system` | BOOLEAN | Not Null | Built-in role protection flag |
| `created_at` | DATETIME | Not Null | Creation timestamp |

#### 4. `permissions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Permission ID |
| `permission_name` | VARCHAR(100) | Unique, Not Null | Canonical key (e.g., `assessment.manage`, `reports.executive`) |
| `permission_group` | VARCHAR(50) | Not Null | `EMPLOYEE`, `SUB_ADMIN`, `DEPARTMENT`, `REPORTS`, `ASSESSMENT`, `TRAINING`, `ORGANIZATION` |
| `description` | VARCHAR(255) | Not Null | Human-readable privilege description |
| `created_at` | DATETIME | Not Null | Creation timestamp |

#### 5. `users`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Unique user identifier |
| `organization_id` | UUID | FK (`organizations.id`), Nullable | Null exclusively for `SUPERADMIN`; required for tenant users |
| `full_name` | VARCHAR(255) | Not Null | Full display name |
| `email` | VARCHAR(255) | Not Null | Login email address |
| `employee_id` | VARCHAR(100) | Nullable | Organization employee code |
| `password_hash` | VARCHAR(255) | Nullable | Argon2id password digest (null until invite accepted) |
| `role` | VARCHAR(50) | FK (`roles.name`), Not Null | Assigned role tier |
| `department_id` | UUID | FK (`departments.id`), Nullable | Assigned department |
| `designation` | VARCHAR(150) | Nullable | Job title / designation |
| `status` | VARCHAR(32) | Not Null | `PENDING_ACTIVATION`, `ACTIVE`, or `INACTIVE` |
| `is_verified` | BOOLEAN | Not Null | Activation verification flag |
| `created_by` | UUID | FK (`users.id`), Nullable | Inviting administrator ID |
| `created_at`, `updated_at` | DATETIME | Not Null | Account lifecycle timestamps |

#### 6. `user_permissions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Assignment ID |
| `user_id` | UUID | FK (`users.id`), Not Null | Target Sub-Admin ID |
| `permission_id` | UUID | FK (`permissions.id`), Not Null | Granted permission ID |
| `granted_by` | UUID | FK (`users.id`), Nullable | Admin who delegated permission |
| `created_at` | DATETIME | Not Null | Timestamp |

#### 7. `user_sessions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Session ID |
| `session_token_hash` | VARCHAR(255) | Unique, Not Null | HMAC-SHA256 digest of `HttpOnly` session cookie |
| `csrf_token_hash` | VARCHAR(255) | Not Null | HMAC-SHA256 digest of companion CSRF cookie |
| `user_id` | UUID | FK (`users.id`), Not Null | Authenticated user |
| `organization_id` | UUID | FK (`organizations.id`), Nullable | Bound tenant ID |
| `ip_address`, `user_agent` | VARCHAR | Nullable | Client metadata for audit context |
| `remember_me` | BOOLEAN | Not Null | Extended expiry preference |
| `expires_at`, `revoked_at`, `created_at`, `last_seen_at` | DATETIME | Mixed | Session lifecycle controls |

#### 8. `audit_logs`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Log entry ID |
| `organization_id` | UUID | FK (`organizations.id`), Nullable | Tenant scope (null for platform actions) |
| `actor_user_id` | UUID | FK (`users.id`), Nullable | Acting user ID |
| `action` | VARCHAR(100) | Not Null | Event code (e.g., `ANALYTICS_REPORT_EXPORTED`, `CURRICULUM_SEEDED`) |
| `target_type`, `target_id` | VARCHAR(100) | Required / Nullable | Target entity metadata |
| `description` | TEXT | Not Null | Event summary |
| `metadata` | JSON | Nullable | Structured event context |
| `timestamp` | DATETIME | Not Null | Immutable event time |

### B. Onboarding & Recovery Token Tables (2 Tables)

#### 9. `invitation_tokens`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Invitation ID |
| `organization_id`, `user_id`, `created_by` | UUID | FKs | Tenant, target user, and sender admin |
| `token_hash` | VARCHAR(255) | Unique, Not Null | SHA-256/HMAC token hash |
| `expires_at` | DATETIME | Not Null | Expiration timestamp |
| `used_at` | DATETIME | Nullable | Timestamp when activated |
| `revoked` | BOOLEAN | Not Null | Single-use invalidation flag |
| `delivery_status`, `delivery_error` | VARCHAR(32) / TEXT | Mixed | Email provider status (`SENT` / `FAILED`) & diagnostics |
| `created_at` | DATETIME | Not Null | Creation time |

#### 10. `password_reset_tokens`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Reset token ID |
| `organization_id`, `user_id` | UUID | FKs | Tenant and user reference |
| `token_hash` | VARCHAR(255) | Unique, Not Null | Hashed single-use token |
| `expires_at`, `used_at`, `revoked`, `created_at` | DATETIME / BOOLEAN | Mixed | Expiry and single-use revocation |

### C. Custom Skills, Study Files, Assessments & Courses (9 Tables)

#### 11. `organization_competencies`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Custom competency ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Owning tenant (RLS) |
| `key` | VARCHAR(64) | Not Null | Normalized slug key (e.g., `cloud_security`) |
| `label` | VARCHAR(150) | Not Null | Human-readable skill name |
| `description` | TEXT | Nullable | Mastery criteria |
| `category` | VARCHAR(64) | Not Null | Domain tag (`CLOUD`, `ENGINEERING`, `SALES`, `GENERAL`, etc.) |
| `is_active` | BOOLEAN | Not Null | Soft-delete toggle |
| `created_by` | UUID | FK (`users.id`), Nullable | Author admin |
| `created_at` | DATETIME | Not Null | Timestamp |

#### 12. `learning_materials`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Uploaded file ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Tenant foreign key (RLS) |
| `module_id` | UUID | FK (`training_modules.id`), Nullable | Linked course ID |
| `title` | VARCHAR(255) | Not Null | Display title of study file |
| `file_name` | VARCHAR(255) | Not Null | Original sanitized filename |
| `content_type` | VARCHAR(120) | Not Null | MIME type (`application/pdf`, `text/plain`, etc.) |
| `size_bytes` | INTEGER | Not Null | Byte size (`<= 10 MB`) |
| `content_bytes` | BLOB / BYTEA | Not Null | Binary file contents stored durably in PostgreSQL |
| `uploaded_by` | UUID | FK (`users.id`), Nullable | Uploader admin |
| `created_at` | DATETIME | Not Null | Upload timestamp |

#### 13. `assessments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Assessment ID |
| `organization_id` | UUID | FK (`organizations.id`), Not Null | Tenant foreign key (RLS) |
| `title`, `description` | VARCHAR(255) / TEXT | Required / Nullable | Assessment heading and instructions |
| `category`, `difficulty` | VARCHAR(64) / VARCHAR(32) | Not Null | Classification metadata |
| `estimated_minutes` | INTEGER | Not Null | Recommended duration |
| `cover_image_url` | VARCHAR(512) | Nullable | Card cover graphic |
| `passing_score` | FLOAT | Not Null | Pass/certification gate (default `80.0`) |
| `is_universal` | BOOLEAN | Not Null | Marks Company-Wide Universal Entry Diagnostic |
| `target_competency_key` | VARCHAR(64) | Nullable | Target skill key for Certification Exams |
| `is_active` | BOOLEAN | Not Null | Active status |
| `created_by`, `created_at`, `updated_at` | UUID / DATETIME | Mixed | Authorship and timestamps |

#### 14. `assessment_questions`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id` | UUID | PK, Not Null | Question ID |
| `organization_id`, `assessment_id` | UUID | FKs, Not Null | Tenant & parent assessment |
| `competency_key` | VARCHAR(64) | Not Null | Skill measured by this question |
| `question_type` | VARCHAR(32) | Not Null | `mcq`, `multi_select`, or `typing` |
| `prompt_text` | TEXT | Not Null | Real-world scenario/challenge prompt |
| `options_json` | JSON | Not Null | Choice strings for `mcq`/`multi_select` |
| `correct_option_index` | INTEGER | Not Null | Correct index for `mcq` |
| `metadata_json` | JSON | Nullable | `rubric_groups`, `forbidden_patterns`, `correct_indices`, `snippet`, `sample_answer` |
| `explanation`, `image_url` | TEXT / VARCHAR(512) | Nullable | Post-submit educational rationale |
| `max_score`, `order_index` | FLOAT / INTEGER | Not Null | Points & question ordering |

#### 15. `assessment_assignments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `assessment_id`, `user_id`, `assigned_by` | UUID | PK + FKs | Assignment mapping |
| `status` | VARCHAR(32) | Not Null | `ASSIGNED`, `COMPLETED` |
| `due_at`, `assigned_at` | DATETIME | Nullable / Required | Due date and assignment timestamp |

#### 16. `assessment_attempts`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `assessment_id`, `user_id` | UUID | PK + FKs | Attempt record |
| `attempt_number` | INTEGER | Not Null | Sequential retake counter |
| `status` | VARCHAR(32) | Not Null | `IN_PROGRESS` or `SUBMITTED` |
| `total_score` | FLOAT | Nullable | Percentage score (`0`–`100`) |
| `competency_scores_json` | JSON | Nullable | Per-skill scores for this attempt |
| `ai_analysis_json` | JSON | Nullable | Stored Groq / fallback skill-gap report & study plan |
| `started_at`, `submitted_at` | DATETIME | Required / Nullable | Execution timestamps |

#### 17. `assessment_responses`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `attempt_id`, `question_id`, `user_id` | UUID | PK + FKs | Per-question submission |
| `competency_key` | VARCHAR(64) | Not Null | Evaluated skill key |
| `selected_option_index`, `selected_indices_json`, `response_text` | INT / JSON / TEXT | Mixed | Learner's answer by question type |
| `feedback_json` | JSON | Nullable | Matched/missing rubric criteria & forbidden pattern hits |
| `is_correct` | BOOLEAN | Not Null | Correctness flag |
| `score_awarded`, `max_score` | FLOAT | Not Null | Points earned vs. max |
| `answered_at` | DATETIME | Not Null | Submission timestamp |

#### 18. `training_modules`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `created_by` | UUID | PK + FKs | Course record & author |
| `title`, `description` | VARCHAR(255) / TEXT | Required / Nullable | Course title and overview |
| `competency_key`, `level` | VARCHAR(64) / VARCHAR(32) | Not Null | Target skill & difficulty (`BEGINNER`/`INTERMEDIATE`/`ADVANCED`) |
| `thumbnail_url`, `video_url` | VARCHAR(512) | Nullable | Cover image and primary video URL |
| `video_duration_seconds`, `estimated_minutes`, `xp_reward` | INTEGER | Not Null | Duration metadata & XP payout |
| `lessons_json`, `quiz_json` | JSON | Nullable | Ordered video/reading lessons & end-of-course mastery questions |
| `is_active`, `created_at`, `updated_at` | BOOLEAN / DATETIME | Mixed | Course lifecycle |

#### 19. `module_assignments`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `module_id`, `user_id`, `assigned_by` | UUID | PK + FKs | Employee enrollment record |
| `status` | VARCHAR(32) | Not Null | `ASSIGNED`, `IN_PROGRESS`, `COMPLETED` |
| `progress_percent` | FLOAT | Not Null | `0.0` to `100.0` completion progress |
| `completed_lessons_json` | JSON | Nullable | List of completed lesson IDs |
| `quiz_score` | FLOAT | Nullable | Mastery quiz percentage |
| `started_at`, `completed_at`, `assigned_at` | DATETIME | Mixed | Enrollment progress timestamps |

### D. Analytics, Groq Recommendations & Gamification Tables (6 Tables)

#### 20. `employee_skill_snapshots`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id`, `attempt_id` | UUID | PK + FKs | Historical score checkpoint |
| `velmiq_score` | FLOAT | Not Null | True cumulative competency average at submission time |
| `competency_scores_json` | JSON | Not Null | Per-competency cumulative breakdown |
| `assessment_count` | INTEGER | Not Null | Submitted attempt count |
| `recorded_at` | DATETIME | Not Null | Checkpoint timestamp |

#### 21. `learning_recommendations`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Personalized gap recommendation |
| `competency_key` | VARCHAR(64) | Not Null | Weak skill (`< 80%`) |
| `recommended_module_id` | UUID | FK (`training_modules.id`), Nullable | Recommended course |
| `recommended_assessment_id` | UUID | FK (`assessments.id`), Nullable | Matching Certification Exam |
| `reason`, `ai_summary` | TEXT | Required / Nullable | Diagnostic explanation & study plan |
| `ai_provider` | VARCHAR(32) | Nullable | `groq` or `deterministic` |
| `priority`, `status` | VARCHAR(16) / VARCHAR(32) | Not Null | `HIGH`/`MEDIUM`, `ACTIVE`/`COMPLETED`/`DISMISSED` |
| `created_at`, `updated_at` | DATETIME | Not Null | Recommendation timestamps |

#### 22. `game_attempts`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Skill Arena practice run |
| `game_key`, `game_title`, `competency_key` | VARCHAR | Not Null | Drill identifier and mapped skill |
| `status`, `score`, `accuracy_percent` | VARCHAR / FLOAT | Mixed | Completion state and practice accuracy (isolated from `velmiq_score`) |
| `correct_count`, `total_count`, `xp_earned` | INTEGER | Not Null | Counters & engagement XP |
| `started_at`, `completed_at` | DATETIME | Required / Nullable | Timestamps |

#### 23. `employee_gamification_profiles`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Engagement profile (unique per user) |
| `xp_total`, `level` | INTEGER | Not Null | Cumulative XP & computed Explorer/Master tier |
| `current_streak_days`, `longest_streak_days` | INTEGER | Not Null | Daily learning streak counters |
| `last_activity_date`, `updated_at` | DATE / DATETIME | Mixed | Streak calculation reference |

#### 24. `employee_badges`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Earned achievement record |
| `badge_key`, `badge_name`, `description` | VARCHAR | Not Null | Catalog badge metadata |
| `unlocked_at` | DATETIME | Not Null | Unlock timestamp |

#### 25. `employee_activities`
| Column | Type | Null / Key | Description |
|---|---|---|---|
| `id`, `organization_id`, `user_id` | UUID | PK + FKs | Chronological learner timeline event |
| `activity_type`, `reference_type`, `reference_id` | VARCHAR | Not Null | e.g., `ASSESSMENT_SUBMITTED`, `LESSON_COMPLETED`, `XP_AWARDED` |
| `title`, `details_json`, `occurred_at` | VARCHAR / JSON / DATETIME | Mixed | Activity headline, payload, and time |
