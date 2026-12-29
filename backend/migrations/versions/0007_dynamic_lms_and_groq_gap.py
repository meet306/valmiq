"""Add custom organization competencies, learning materials, universal tests, and Groq AI gap fields.

Revision ID: 0007_dynamic_lms_and_groq_gap
Revises: 0006_interactive_question_types
Create Date: 2026-12-29 10:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0007_dynamic_lms_and_groq_gap"
down_revision: Union[str, Sequence[str], None] = "0006_interactive_question_types"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_NEW_TABLES = ("organization_competencies", "learning_materials")
_PRIVILEGED_CHECK = (
    "(current_setting('app.rls_bypass', true) = 'on' "
    "OR current_setting('app.is_superadmin', true) = 'true')"
)


def upgrade() -> None:
    """Create dynamic competency/material tables and extend assessments, attempts, and recommendations."""
    op.create_table(
        "organization_competencies",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("key", sa.String(length=64), nullable=False),
        sa.Column("label", sa.String(length=150), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column(
            "category",
            sa.String(length=64),
            nullable=False,
            server_default="GENERAL",
        ),
        sa.Column(
            "is_active",
            sa.Boolean(),
            nullable=False,
            server_default=sa.true(),
        ),
        sa.Column("created_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("organization_id", "key", name="uq_org_competency_key"),
    )
    op.create_index(
        "ix_org_competencies_organization_id",
        "organization_competencies",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_org_competencies_org_active",
        "organization_competencies",
        ["organization_id", "is_active"],
        unique=False,
    )

    op.create_table(
        "learning_materials",
        sa.Column("id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("organization_id", sa.Uuid(as_uuid=True), nullable=False),
        sa.Column("module_id", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("file_name", sa.String(length=255), nullable=False),
        sa.Column(
            "content_type",
            sa.String(length=120),
            nullable=False,
            server_default="application/octet-stream",
        ),
        sa.Column("size_bytes", sa.Integer(), nullable=False),
        sa.Column("content_bytes", sa.LargeBinary(), nullable=False),
        sa.Column("uploaded_by", sa.Uuid(as_uuid=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["module_id"], ["training_modules.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(
            ["organization_id"], ["organizations.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_learning_materials_organization_id",
        "learning_materials",
        ["organization_id"],
        unique=False,
    )
    op.create_index(
        "ix_learning_materials_module_id",
        "learning_materials",
        ["module_id"],
        unique=False,
    )
    op.create_index(
        "ix_learning_materials_org_mod",
        "learning_materials",
        ["organization_id", "module_id"],
        unique=False,
    )

    op.add_column(
        "assessments",
        sa.Column(
            "is_universal",
            sa.Boolean(),
            nullable=False,
            server_default=sa.false(),
        ),
    )
    op.add_column(
        "assessments",
        sa.Column("target_competency_key", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "assessment_attempts",
        sa.Column("ai_analysis_json", sa.JSON(), nullable=True),
    )
    op.add_column(
        "learning_recommendations",
        sa.Column("recommended_assessment_id", sa.Uuid(as_uuid=True), nullable=True),
    )
    op.add_column(
        "learning_recommendations",
        sa.Column("ai_summary", sa.Text(), nullable=True),
    )
    op.add_column(
        "learning_recommendations",
        sa.Column("ai_provider", sa.String(length=32), nullable=True),
    )
    if op.get_bind().dialect.name == "postgresql":
        op.create_foreign_key(
            "fk_recommendations_assessment_id",
            "learning_recommendations",
            "assessments",
            ["recommended_assessment_id"],
            ["id"],
            ondelete="SET NULL",
        )
        for table in _NEW_TABLES:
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
    """Drop dynamic LMS columns, tables, and RLS policies."""
    if op.get_bind().dialect.name == "postgresql":
        for table in _NEW_TABLES:
            op.execute(f"DROP POLICY IF EXISTS tenant_isolation_{table} ON {table};")
            op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")
        op.drop_constraint(
            "fk_recommendations_assessment_id",
            "learning_recommendations",
            type_="foreignkey",
        )

    op.drop_column("learning_recommendations", "ai_provider")
    op.drop_column("learning_recommendations", "ai_summary")
    op.drop_column("learning_recommendations", "recommended_assessment_id")
    op.drop_column("assessment_attempts", "ai_analysis_json")
    op.drop_column("assessments", "target_competency_key")
    op.drop_column("assessments", "is_universal")

    for table in reversed(_NEW_TABLES):
        op.drop_table(table)
