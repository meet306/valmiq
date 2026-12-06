"""Enable PostgreSQL Row-Level Security (RLS) defense-in-depth policies.

Revision ID: 0003_enable_postgresql_rls
Revises: 0002_seed_permissions
Create Date: 2026-12-06 11:40:00.000000

"""
from typing import Sequence, Union

from alembic import op


revision: str = "0003_enable_postgresql_rls"
down_revision: Union[str, Sequence[str], None] = "0002_seed_permissions"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

_TENANT_TABLES = (
    "departments",
    "users",
    "user_sessions",
    "invitation_tokens",
    "password_reset_tokens",
    "audit_logs",
)

_PRIVILEGED_CHECK = (
    "(current_setting('app.rls_bypass', true) = 'on' "
    "OR current_setting('app.is_superadmin', true) = 'true')"
)


def upgrade() -> None:
    """Create PostgreSQL RLS policies for multi-tenant isolation."""
    if op.get_bind().dialect.name != "postgresql":
        return

    # Organizations table isolates by primary key id.
    op.execute("ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE organizations FORCE ROW LEVEL SECURITY;")
    op.execute(
        f"""
        CREATE POLICY tenant_isolation_organizations ON organizations
        USING (
            {_PRIVILEGED_CHECK}
            OR id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        )
        WITH CHECK (
            {_PRIVILEGED_CHECK}
            OR id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
        );
        """
    )

    # Tenant-owned tables isolate by organization_id.
    for table in _TENANT_TABLES:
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

    # User permissions isolate via owning user's organization_id.
    op.execute("ALTER TABLE user_permissions ENABLE ROW LEVEL SECURITY;")
    op.execute("ALTER TABLE user_permissions FORCE ROW LEVEL SECURITY;")
    op.execute(
        f"""
        CREATE POLICY tenant_isolation_user_permissions ON user_permissions
        USING (
            {_PRIVILEGED_CHECK}
            OR EXISTS (
                SELECT 1 FROM users u
                WHERE u.id = user_permissions.user_id
                  AND u.organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
            )
        )
        WITH CHECK (
            {_PRIVILEGED_CHECK}
            OR EXISTS (
                SELECT 1 FROM users u
                WHERE u.id = user_permissions.user_id
                  AND u.organization_id = NULLIF(current_setting('app.current_organization_id', true), '')::uuid
            )
        );
        """
    )


def downgrade() -> None:
    """Drop PostgreSQL RLS policies."""
    if op.get_bind().dialect.name != "postgresql":
        return

    op.execute(
        "DROP POLICY IF EXISTS tenant_isolation_user_permissions ON user_permissions;"
    )
    op.execute("ALTER TABLE user_permissions DISABLE ROW LEVEL SECURITY;")

    for table in _TENANT_TABLES:
        op.execute(f"DROP POLICY IF EXISTS tenant_isolation_{table} ON {table};")
        op.execute(f"ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;")

    op.execute(
        "DROP POLICY IF EXISTS tenant_isolation_organizations ON organizations;"
    )
    op.execute("ALTER TABLE organizations DISABLE ROW LEVEL SECURITY;")
