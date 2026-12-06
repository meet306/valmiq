"""Add learning, activity tracking, analytics tables, executive permission, and PostgreSQL RLS.

Revision ID: 0004_learning_analytics_and_rls
Revises: 0003_enable_postgresql_rls
Create Date: 2026-12-06 13:10:00.000000

"""
from typing import Sequence, Union
import uuid

from alembic import op
import sqlalchemy as sa


revision: str = "0004_learning_analytics_and_rls"
down_revision: Union[str, Sequence[str], None] = "0003_enable_postgresql_rls"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_NEW_TENANT_TABLES = (
    "assessments",
    "assessment_questions",
    "assessment_assignments",
    "assessment_attempts",
    "assessment_responses",
    "training_modules",
    "module_assignments",
    "game_attempts",
    "employee_skill_snapshots",
    "employee_gamification_profiles",
    "employee_badges",
    "learning_recommendations",
    "employee_activities",
)

_PRIVILEGED_CHECK = (
    "(current_setting('app.rls_bypass', true) = 'on' "
    "OR current_setting('app.is_superadmin', true) = 'true')"
)


def upgrade() -> None:
    """Create learning/analytics tables, seed reports.executive, and enable RLS."""
    op.create_table(
        "assessments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("passing_score", sa.Float(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_assessments_org_active",
        "assessments",
        ["organization_id", "is_active"],
        unique=False,
    )
    op.create_index(
        "ix_assessments_organization_id",
        "assessments",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "assessment_questions",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("assessment_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("competency_key", sa.String(length=64), nullable=False),
        sa.Column("prompt_text", sa.Text(), nullable=False),
        sa.Column("options_json", sa.JSON(), nullable=False),
        sa.Column("correct_option_index", sa.Integer(), nullable=False),
        sa.Column("max_score", sa.Float(), nullable=False),
        sa.Column("order_index", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["assessment_id"], ["assessments.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_assessment_questions_assessment",
        "assessment_questions",
        ["assessment_id", "order_index"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_questions_assessment_id",
        "assessment_questions",
        ["assessment_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_questions_competency_key",
        "assessment_questions",
        ["competency_key"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_questions_organization_id",
        "assessment_questions",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "assessment_assignments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("assessment_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("assigned_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("due_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "assigned_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["assessment_id"], ["assessments.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["assigned_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "assessment_id", "user_id", name="uq_assessment_assignment_user"
        ),
    )
    op.create_index(
        "ix_assessment_assignments_assessment_id",
        "assessment_assignments",
        ["assessment_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_assignments_org_user",
        "assessment_assignments",
        ["organization_id", "user_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_assignments_organization_id",
        "assessment_assignments",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_assignments_user_id",
        "assessment_assignments",
        ["user_id"],
        unique=False,
    )

    op.create_table(
        "assessment_attempts",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("assessment_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("attempt_number", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("total_score", sa.Float(), nullable=True),
        sa.Column("competency_scores_json", sa.JSON(), nullable=True),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["assessment_id"], ["assessments.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_assessment_attempts_assessment_id",
        "assessment_attempts",
        ["assessment_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_attempts_org_assessment",
        "assessment_attempts",
        ["organization_id", "assessment_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_attempts_org_user_submitted",
        "assessment_attempts",
        ["organization_id", "user_id", "submitted_at"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_attempts_organization_id",
        "assessment_attempts",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_attempts_status", "assessment_attempts", ["status"], unique=False
    )
    op.create_index(
        "ix_assessment_attempts_submitted_at",
        "assessment_attempts",
        ["submitted_at"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_attempts_user_id",
        "assessment_attempts",
        ["user_id"],
        unique=False,
    )

    op.create_table(
        "assessment_responses",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("attempt_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("question_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("competency_key", sa.String(length=64), nullable=False),
        sa.Column("selected_option_index", sa.Integer(), nullable=False),
        sa.Column("is_correct", sa.Boolean(), nullable=False),
        sa.Column("score_awarded", sa.Float(), nullable=False),
        sa.Column("max_score", sa.Float(), nullable=False),
        sa.Column(
            "answered_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["attempt_id"], ["assessment_attempts.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["question_id"], ["assessment_questions.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "attempt_id", "question_id", name="uq_attempt_question_response"
        ),
    )
    op.create_index(
        "ix_assessment_responses_attempt_id",
        "assessment_responses",
        ["attempt_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_responses_competency_key",
        "assessment_responses",
        ["competency_key"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_responses_org_user",
        "assessment_responses",
        ["organization_id", "user_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_responses_organization_id",
        "assessment_responses",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_responses_question_id",
        "assessment_responses",
        ["question_id"],
        unique=False,
    )
    op.create_index(
        "ix_assessment_responses_user_id",
        "assessment_responses",
        ["user_id"],
        unique=False,
    )

    op.create_table(
        "training_modules",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("competency_key", sa.String(length=64), nullable=False),
        sa.Column("estimated_minutes", sa.Integer(), nullable=False),
        sa.Column("xp_reward", sa.Integer(), nullable=False),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_training_modules_competency_key",
        "training_modules",
        ["competency_key"],
        unique=False,
    )
    op.create_index(
        "ix_training_modules_org_active",
        "training_modules",
        ["organization_id", "is_active"],
        unique=False,
    )
    op.create_index(
        "ix_training_modules_organization_id",
        "training_modules",
        ["organization_id"],
        unique=False,
    )

    op.create_table(
        "module_assignments",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("module_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("assigned_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("progress_percent", sa.Float(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "assigned_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["assigned_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["module_id"], ["training_modules.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("module_id", "user_id", name="uq_module_assignment_user"),
    )
    op.create_index(
        "ix_module_assignments_completed_at",
        "module_assignments",
        ["completed_at"],
        unique=False,
    )
    op.create_index(
        "ix_module_assignments_module_id",
        "module_assignments",
        ["module_id"],
        unique=False,
    )
    op.create_index(
        "ix_module_assignments_org_user",
        "module_assignments",
        ["organization_id", "user_id"],
        unique=False,
    )
    op.create_index(
        "ix_module_assignments_organization_id",
        "module_assignments",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_module_assignments_status", "module_assignments", ["status"], unique=False
    )
    op.create_index(
        "ix_module_assignments_user_id",
        "module_assignments",
        ["user_id"],
        unique=False,
    )

    op.create_table(
        "game_attempts",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("game_key", sa.String(length=64), nullable=False),
        sa.Column("game_title", sa.String(length=255), nullable=False),
        sa.Column("competency_key", sa.String(length=64), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("score", sa.Float(), nullable=True),
        sa.Column("accuracy_percent", sa.Float(), nullable=True),
        sa.Column("correct_count", sa.Integer(), nullable=False),
        sa.Column("total_count", sa.Integer(), nullable=False),
        sa.Column("xp_earned", sa.Integer(), nullable=False),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_game_attempts_competency_key",
        "game_attempts",
        ["competency_key"],
        unique=False,
    )
    op.create_index(
        "ix_game_attempts_completed_at",
        "game_attempts",
        ["completed_at"],
        unique=False,
    )
    op.create_index(
        "ix_game_attempts_game_key", "game_attempts", ["game_key"], unique=False
    )
    op.create_index(
        "ix_game_attempts_org_user_completed",
        "game_attempts",
        ["organization_id", "user_id", "completed_at"],
        unique=False,
    )
    op.create_index(
        "ix_game_attempts_organization_id",
        "game_attempts",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_game_attempts_user_id", "game_attempts", ["user_id"], unique=False
    )

    op.create_table(
        "employee_skill_snapshots",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("attempt_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("velmiq_score", sa.Float(), nullable=False),
        sa.Column("competency_scores_json", sa.JSON(), nullable=False),
        sa.Column("assessment_count", sa.Integer(), nullable=False),
        sa.Column(
            "recorded_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["attempt_id"], ["assessment_attempts.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_employee_skill_snapshots_organization_id",
        "employee_skill_snapshots",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_employee_skill_snapshots_recorded_at",
        "employee_skill_snapshots",
        ["recorded_at"],
        unique=False,
    )
    op.create_index(
        "ix_employee_skill_snapshots_user_id",
        "employee_skill_snapshots",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        "ix_skill_snapshots_org_user_recorded",
        "employee_skill_snapshots",
        ["organization_id", "user_id", "recorded_at"],
        unique=False,
    )

    op.create_table(
        "employee_gamification_profiles",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("xp_total", sa.Integer(), nullable=False),
        sa.Column("level", sa.Integer(), nullable=False),
        sa.Column("current_streak_days", sa.Integer(), nullable=False),
        sa.Column("longest_streak_days", sa.Integer(), nullable=False),
        sa.Column("last_activity_date", sa.Date(), nullable=True),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(
        "ix_employee_gamification_profiles_organization_id",
        "employee_gamification_profiles",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_employee_gamification_profiles_user_id",
        "employee_gamification_profiles",
        ["user_id"],
        unique=True,
    )

    op.create_table(
        "employee_badges",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("badge_key", sa.String(length=64), nullable=False),
        sa.Column("badge_name", sa.String(length=120), nullable=False),
        sa.Column("description", sa.String(length=255), nullable=False),
        sa.Column(
            "unlocked_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id", "badge_key", name="uq_employee_badge_key"),
    )
    op.create_index(
        "ix_employee_badges_organization_id",
        "employee_badges",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_employee_badges_user_id", "employee_badges", ["user_id"], unique=False
    )

    op.create_table(
        "learning_recommendations",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("competency_key", sa.String(length=64), nullable=False),
        sa.Column("recommended_module_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column("priority", sa.String(length=16), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["recommended_module_id"], ["training_modules.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_learning_recommendations_organization_id",
        "learning_recommendations",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_learning_recommendations_user_id",
        "learning_recommendations",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        "ix_recommendations_org_user_status",
        "learning_recommendations",
        ["organization_id", "user_id", "status"],
        unique=False,
    )

    op.create_table(
        "employee_activities",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("user_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("activity_type", sa.String(length=64), nullable=False),
        sa.Column("reference_type", sa.String(length=64), nullable=False),
        sa.Column("reference_id", sa.String(length=100), nullable=False),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("details_json", sa.JSON(), nullable=True),
        sa.Column(
            "occurred_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_employee_activities_activity_type",
        "employee_activities",
        ["activity_type"],
        unique=False,
    )
    op.create_index(
        "ix_employee_activities_occurred_at",
        "employee_activities",
        ["occurred_at"],
        unique=False,
    )
    op.create_index(
        "ix_employee_activities_org_occurred",
        "employee_activities",
        ["organization_id", "occurred_at"],
        unique=False,
    )
    op.create_index(
        "ix_employee_activities_org_type",
        "employee_activities",
        ["organization_id", "activity_type"],
        unique=False,
    )
    op.create_index(
        "ix_employee_activities_org_user_occurred",
        "employee_activities",
        ["organization_id", "user_id", "occurred_at"],
        unique=False,
    )
    op.create_index(
        "ix_employee_activities_organization_id",
        "employee_activities",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_employee_activities_user_id",
        "employee_activities",
        ["user_id"],
        unique=False,
    )

    permissions_table = sa.table(
        "permissions",
        sa.column("id", sa.Uuid(as_uuid=True)),
        sa.column("permission_name", sa.String()),
        sa.column("permission_group", sa.String()),
        sa.column("description", sa.String()),
    )
    op.bulk_insert(
        permissions_table,
        [
            {
                "id": uuid.uuid5(uuid.NAMESPACE_DNS, "velmiq.permission.reports.executive"),
                "permission_name": "reports.executive",
                "permission_group": "REPORTS",
                "description": "View Executive Organization Intelligence dashboard",
            }
        ],
    )

    if op.get_bind().dialect.name == "postgresql":
        for table in _NEW_TENANT_TABLES:
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;")
            op.execute(f"ALTER TABLE {table} FORCE ROW LEVEL SECURITY;")
            op.execute(
                f"""
                CREATE POLICY tenant_isolation_{table} ON {table}
                USING (
                    {_PRIVILEGED_CHECK}
                    OR organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
                )
                WITH CHECK (
                    {_PRIVILEGED_CHECK}
                    OR organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
                );
                """
            )


def downgrade() -> None:
    """Drop learning/analytics tables, RLS policies, and reports.executive permission."""
    if op.get_bind().dialect.name == "postgresql":
        for table in _NEW_TENANT_TABLES:
            op.execute(f"DROP POLICY IF EXISTS tenant_isolation_{table} ON {table};")
            op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")

    op.execute(
        sa.text("DELETE FROM permissions WHERE permission_name = 'reports.executive'")
    )

    for table in reversed(_NEW_TENANT_TABLES):
        op.drop_table(table)
