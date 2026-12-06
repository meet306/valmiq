"""Audit log query routes for Superadmin and Organization Admin."""

import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import require_role
from app.models import User, UserRole
from app.schemas.audit_log import PaginatedAuditLogsResponse
from app.services.audit_service import list_audit_logs

router = APIRouter(prefix="/api/audit-logs", tags=["Audit Logs"])


@router.get("", response_model=PaginatedAuditLogsResponse)
def get_audit_logs(
    organization_id: uuid.UUID | None = Query(default=None),
    action: str | None = Query(default=None, max_length=100),
    target_type: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    current_user: User = Depends(
        require_role(UserRole.SUPERADMIN, UserRole.ORGANIZATION_ADMIN)
    ),
    db: Session = Depends(get_db),
) -> PaginatedAuditLogsResponse:
    """Return platform-level audit logs for Superadmin or org-scoped logs for Org Admin."""
    items, total = list_audit_logs(
        db,
        actor=current_user,
        requested_organization_id=organization_id,
        action_filter=action,
        target_type_filter=target_type,
        search=search,
        page=page,
        page_size=page_size,
    )
    return PaginatedAuditLogsResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
    )
