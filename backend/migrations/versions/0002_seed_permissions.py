"""Seed granular permissions catalog.

Revision ID: 0002_seed_permissions
Revises: 0001_initial_schema
Create Date: 2026-12-06 11:30:00.000000

"""
from typing import Sequence, Union
import uuid

from alembic import op
import sqlalchemy as sa


revision: str = "0002_seed_permissions"
down_revision: Union[str, Sequence[str], None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


_PERMISSIONS = [
    ("employee.view", "EMPLOYEE", "View organization employees"),
    ("employee.create", "EMPLOYEE", "Create employee accounts"),
    ("employee.update", "EMPLOYEE", "Update employee details"),
    ("employee.activate", "EMPLOYEE", "Activate employee accounts"),
    ("employee.deactivate", "EMPLOYEE", "Deactivate employee accounts"),
    ("subadmin.view", "SUB_ADMIN", "View Sub Admin accounts"),
    ("subadmin.create", "SUB_ADMIN", "Create Sub Admin accounts"),
    (
        "subadmin.update",
        "SUB_ADMIN",
        "Update Sub Admin details and delegated permissions",
    ),
    ("subadmin.deactivate", "SUB_ADMIN", "Deactivate Sub Admin accounts"),
    ("department.view", "DEPARTMENT", "View departments"),
    ("department.create", "DEPARTMENT", "Create departments"),
    ("department.update", "DEPARTMENT", "Update departments"),
    ("department.delete", "DEPARTMENT", "Delete departments"),
    ("reports.view", "REPORTS", "View organization reports"),
    ("reports.export", "REPORTS", "Export organization reports"),
    ("assessment.view", "ASSESSMENT", "View assessments"),
    ("assessment.assign", "ASSESSMENT", "Assign assessments to employees"),
    ("assessment.manage", "ASSESSMENT", "Manage assessment configuration"),
    ("training.view", "TRAINING", "View training modules"),
    ("training.assign", "TRAINING", "Assign training to employees"),
    ("training.manage", "TRAINING", "Manage training programs"),
    ("organization.view", "ORGANIZATION", "View organization details and settings"),
    (
        "organization.update",
        "ORGANIZATION",
        "Update permitted organization settings",
    ),
]


def upgrade() -> None:
    """Insert canonical granular permissions."""
    permissions_table = sa.table(
        "permissions",
        sa.column("id", sa.Uuid(as_uuid=True)),
        sa.column("permission_name", sa.String()),
        sa.column("permission_group", sa.String()),
        sa.column("description", sa.String()),
    )
    rows = [
        {
            "id": uuid.uuid5(uuid.NAMESPACE_DNS, f"velmiq.permission.{name}"),
            "permission_name": name,
            "permission_group": group,
            "description": desc,
        }
        for name, group, desc in _PERMISSIONS
    ]
    op.bulk_insert(permissions_table, rows)


def downgrade() -> None:
    """Remove seeded granular permissions."""
    names = [name for name, _, _ in _PERMISSIONS]
    op.execute(
        sa.text(
            "DELETE FROM permissions WHERE permission_name IN ("
            + ", ".join(f"'{n}'" for n in names)
            + ")"
        )
    )
