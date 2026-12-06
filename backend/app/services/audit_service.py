"""Audit logging helpers and tenant-isolated audit log queries."""

from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models import AuditLog, User, UserRole
from app.schemas.audit_log import AuditLogItemResponse

_SENSITIVE_KEY_FRAGMENTS = (
    "password",
    "secret",
    "token",
    "session",
    "cookie",
    "hash",
)


def sanitize_audit_metadata(
    metadata: dict[str, Any] | None,
) -> dict[str, Any] | None:
    """Strip sensitive keys so secrets, raw tokens, and passwords are never logged."""
    if metadata is None:
        return None
    cleaned: dict[str, Any] = {}
    for key, value in metadata.items():
        lowered = key.lower()
        if any(fragment in lowered for fragment in _SENSITIVE_KEY_FRAGMENTS):
            continue
        cleaned[key] = value
    return cleaned or None


def record_audit_log(
    db: Session,
    *,
    organization_id: uuid.UUID | None,
    actor_user_id: uuid.UUID | None,
    action: str,
    target_type: str,
    target_id: str | None,
    description: str,
    metadata: dict[str, Any] | None = None,
) -> AuditLog:
    """Append a sanitized audit log entry to the current database session."""
    entry = AuditLog(
        organization_id=organization_id,
        actor_user_id=actor_user_id,
        action=action,
        target_type=target_type,
        target_id=target_id,
        description=description,
        metadata_json=sanitize_audit_metadata(metadata),
    )
    db.add(entry)
    return entry


def list_audit_logs(
    db: Session,
    *,
    actor: User,
    requested_organization_id: uuid.UUID | None = None,
    action_filter: str | None = None,
    target_type_filter: str | None = None,
    search: str | None = None,
    page: int = 1,
    page_size: int = 25,
) -> tuple[list[AuditLogItemResponse], int]:
    """Query audit logs with strict tenant isolation based on actor's authenticated session."""
    stmt = select(AuditLog).options(selectinload(AuditLog.actor))
    count_stmt = select(func.count(AuditLog.id))

    if actor.role == UserRole.SUPERADMIN.value:
        if requested_organization_id is not None:
            stmt = stmt.where(AuditLog.organization_id == requested_organization_id)
            count_stmt = count_stmt.where(
                AuditLog.organization_id == requested_organization_id
            )
    elif actor.role == UserRole.ORGANIZATION_ADMIN.value:
        if (
            requested_organization_id is not None
            and requested_organization_id != actor.organization_id
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot access audit logs for another organization.",
            )
        stmt = stmt.where(AuditLog.organization_id == actor.organization_id)
        count_stmt = count_stmt.where(
            AuditLog.organization_id == actor.organization_id
        )
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view audit logs.",
        )

    if action_filter and action_filter.strip():
        normalized_action = action_filter.strip().upper()
        stmt = stmt.where(AuditLog.action == normalized_action)
        count_stmt = count_stmt.where(AuditLog.action == normalized_action)

    if target_type_filter and target_type_filter.strip():
        normalized_target = target_type_filter.strip().upper()
        stmt = stmt.where(AuditLog.target_type == normalized_target)
        count_stmt = count_stmt.where(AuditLog.target_type == normalized_target)

    if search and search.strip():
        term = f"%{search.strip()}%"
        cond = or_(
            AuditLog.action.ilike(term),
            AuditLog.description.ilike(term),
            AuditLog.target_type.ilike(term),
        )
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)

    total = db.scalar(count_stmt) or 0
    rows = list(
        db.scalars(
            stmt.order_by(AuditLog.timestamp.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )

    items = [
        AuditLogItemResponse(
            id=row.id,
            organization_id=row.organization_id,
            actor_user_id=row.actor_user_id,
            actor_email=row.actor.email if row.actor else None,
            actor_name=row.actor.full_name if row.actor else None,
            action=row.action,
            target_type=row.target_type,
            target_id=row.target_id,
            description=row.description,
            metadata=row.metadata_json,
            timestamp=row.timestamp,
        )
        for row in rows
    ]
    return items, total
