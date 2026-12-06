"""Add rich curriculum media, interactive lessons, quizzes, and assessment explanations.

Revision ID: 0005_rich_curriculum
Revises: 0004_learning_analytics_and_rls
Create Date: 2026-12-06 14:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0005_rich_curriculum"
down_revision: Union[str, Sequence[str], None] = "0004_learning_analytics_and_rls"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add rich media, lesson storyboard, quiz, and assessment metadata columns."""
    op.add_column(
        "assessments",
        sa.Column(
            "category",
            sa.String(length=64),
            nullable=False,
            server_default="COMPREHENSIVE",
        ),
    )
    op.add_column(
        "assessments",
        sa.Column(
            "difficulty",
            sa.String(length=32),
            nullable=False,
            server_default="STANDARD",
        ),
    )
    op.add_column(
        "assessments",
        sa.Column(
            "estimated_minutes",
            sa.Integer(),
            nullable=False,
            server_default="15",
        ),
    )
    op.add_column(
        "assessments",
        sa.Column("cover_image_url", sa.String(length=512), nullable=True),
    )

    op.add_column(
        "assessment_questions",
        sa.Column("explanation", sa.Text(), nullable=True),
    )
    op.add_column(
        "assessment_questions",
        sa.Column("image_url", sa.String(length=512), nullable=True),
    )

    op.add_column(
        "training_modules",
        sa.Column(
            "level",
            sa.String(length=32),
            nullable=False,
            server_default="INTERMEDIATE",
        ),
    )
    op.add_column(
        "training_modules",
        sa.Column("thumbnail_url", sa.String(length=512), nullable=True),
    )
    op.add_column(
        "training_modules",
        sa.Column("video_url", sa.String(length=512), nullable=True),
    )
    op.add_column(
        "training_modules",
        sa.Column(
            "video_duration_seconds",
            sa.Integer(),
            nullable=False,
            server_default="300",
        ),
    )
    op.add_column(
        "training_modules",
        sa.Column("lessons_json", sa.JSON(), nullable=True),
    )
    op.add_column(
        "training_modules",
        sa.Column("quiz_json", sa.JSON(), nullable=True),
    )

    op.add_column(
        "module_assignments",
        sa.Column("completed_lessons_json", sa.JSON(), nullable=True),
    )
    op.add_column(
        "module_assignments",
        sa.Column("quiz_score", sa.Float(), nullable=True),
    )


def downgrade() -> None:
    """Remove rich curriculum columns."""
    op.drop_column("module_assignments", "quiz_score")
    op.drop_column("module_assignments", "completed_lessons_json")

    op.drop_column("training_modules", "quiz_json")
    op.drop_column("training_modules", "lessons_json")
    op.drop_column("training_modules", "video_duration_seconds")
    op.drop_column("training_modules", "video_url")
    op.drop_column("training_modules", "thumbnail_url")
    op.drop_column("training_modules", "level")

    op.drop_column("assessment_questions", "image_url")
    op.drop_column("assessment_questions", "explanation")

    op.drop_column("assessments", "cover_image_url")
    op.drop_column("assessments", "estimated_minutes")
    op.drop_column("assessments", "difficulty")
    op.drop_column("assessments", "category")
