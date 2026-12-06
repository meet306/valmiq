"""PostgreSQL Row-Level Security (RLS) transaction-local context helpers."""

import uuid

from sqlalchemy import text
from sqlalchemy.orm import Session


def apply_rls_on_connection(connection, context: dict[str, str]) -> None:
    """Apply transaction-local PostgreSQL RLS GUCs on an active DBAPI connection."""
    if connection.dialect.name != "postgresql":
        return

    connection.execute(
        text(
            "SELECT "
            "set_config('app.current_organization_id', :org_id, true), "
            "set_config('app.is_superadmin', :is_superadmin, true), "
            "set_config('app.rls_bypass', :bypass, true)"
        ),
        {
            "org_id": context.get("org_id", ""),
            "is_superadmin": context.get("is_superadmin", "false"),
            "bypass": context.get("bypass", "off"),
        },
    )


def set_rls_tenant_context(
    db: Session,
    *,
    organization_id: uuid.UUID | None,
    is_superadmin: bool = False,
) -> None:
    """Bind tenant RLS context to the session and active PostgreSQL transaction."""
    context = {
        "org_id": str(organization_id) if organization_id is not None else "",
        "is_superadmin": "true" if is_superadmin else "false",
        "bypass": "off",
    }
    db.info["rls_context"] = context
    if db.in_transaction():
        apply_rls_on_connection(db.connection(), context)


def enable_rls_auth_bypass(db: Session) -> None:
    """Temporarily enable transaction-local bypass for pre-auth credential lookups."""
    context = {
        "org_id": "",
        "is_superadmin": "false",
        "bypass": "on",
    }
    db.info["rls_context"] = context
    if db.in_transaction():
        apply_rls_on_connection(db.connection(), context)
