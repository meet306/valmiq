"""Add support for typing, multi-select, and interactive question formats.

Revision ID: 0006_interactive_question_types
Revises: 0005_rich_curriculum
Create Date: 2026-12-08 17:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "0006_interactive_question_types"
down_revision: Union[str, Sequence[str], None] = "0005_rich_curriculum"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add interactive question types, rubric metadata, and typed responses."""
    op.add_column(
        "assessment_questions",
        sa.Column(
            "question_type",
            sa.String(length=32),
            nullable=False,
            server_default="mcq",
        ),
    )
    op.add_column(
        "assessment_questions",
        sa.Column("metadata_json", sa.JSON(), nullable=True),
    )

    op.add_column(
        "assessment_responses",
        sa.Column("response_text", sa.Text(), nullable=True),
    )
    op.add_column(
        "assessment_responses",
        sa.Column("selected_indices_json", sa.JSON(), nullable=True),
    )
    op.add_column(
        "assessment_responses",
        sa.Column("feedback_json", sa.JSON(), nullable=True),
    )


def downgrade() -> None:
    """Drop interactive question type columns."""
    op.drop_column("assessment_responses", "feedback_json")
    op.drop_column("assessment_responses", "selected_indices_json")
    op.drop_column("assessment_responses", "response_text")
    op.drop_column("assessment_questions", "metadata_json")
    op.drop_column("assessment_questions", "question_type")
