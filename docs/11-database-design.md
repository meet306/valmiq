## 11. Database Design 

### 11.1 Storage Architecture & Row-Level Security (RLS) 

Velmiq uses PostgreSQL 16+ managed via SQLAlchemy 2.0 and Alembic migrations ( 0001 – 0007 ) comprising 25 normalized relational tables. Every organization-scoped table includes organization_id protected by ENABLE + FORCE ROW LEVEL SECURITY , bound per transaction via SET LOCAL app.current_organization_id under the non-superuser role velmiq_app .

### 11.2 Complete Data Dictionary (25 Relational Tables) 

|#|Table Name|Group|Key Columns & Purpose|
|---|---|---|---|
|1|organizations|IAM / Tenant|id, name, organization_code, official_email, status|
|2|departments|IAM / Tenant|id, organization_id, name, is_active|
|3|roles|IAM / RBAC|id, name (SUPERADMIN, ORGANIZATION_ADMIN, SUB_ADMIN, EMPLOYEE)|
|4|permissions|IAM / RBAC|id, permission_name, permission_group (24 granular keys)|
|5|users|IAM / Tenant|id, organization_id, email, employee_id, password_hash (Argon2id), role, status|
|6|user_permissions|IAM / RBAC|id, user_id, permission_id, granted_by|
|7|user_sessions|Security|id, session_token_hash, csrf_token_hash, expires_at, revoked_at|
|8|audit_logs|Security|id, organization_id, actor_user_id, action, target_type, timestamp|
|9|invitation_tokens|Tokens|id, user_id, token_hash, expires_at, used_at, delivery_status|
|10|password_reset_tokens|Tokens|id, user_id, token_hash, expires_at, used_at, revoked|
|11|organization_competencies|LMS Studio|id, organization_id, key, label, category, is_active|
|12|learning_materials|LMS Studio|id, module_id, file_name, content_type, size_bytes, content_bytes|
|13|assessments|Assessments|id, title, passing_score (80.0), is_universal, target_competency_key|
|14|assessment_questions|Assessments|id, assessment_id, question_type, options_json, metadata_json|
|15|assessment_assignments|Assessments|id, assessment_id, user_id, status, due_at|
|16|assessment_attempts|Assessments|id, assessment_id, user_id, total_score, ai_analysis_json|
|17|assessment_responses|Assessments|id, attempt_id, question_id, feedback_json, score_awarded|
|18|training_modules|Courses|id, title, competency_key, lessons_json, quiz_json, xp_reward|
|19|module_assignments|Courses|id, module_id, user_id, progress_percent, quiz_score, status|
|20|employee_skill_snapshots|Analytics|id, user_id, attempt_id, velmiq_score, competency_scores_json|
|21|learning_recommendations|Groq AI|id, user_id, competency_key, recommended_module_id, ai_provider, priority|
|22|game_attempts|Gamification|id, user_id, game_key, accuracy_percent, xp_earned|
|23|employee_gamification_profiles|Gamification|id, user_id, xp_total, level, current_streak_days|
|24|employee_badges|Gamification|id, user_id, badge_key, badge_name, unlocked_at|
|25|employee_activities|Timeline|id, user_id, activity_type, title, details_json, occurred_at|
