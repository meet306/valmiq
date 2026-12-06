"""Analytics, Executive Intelligence, Activity Timeline, and Report Export routes."""

from datetime import date
from typing import Any
import uuid

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import (
    get_current_organization,
    get_current_user,
    require_permission,
    require_role,
)
from app.models import AuditLog, Organization, User, UserRole
from app.permissions.rbac import get_effective_permissions
from app.services.analytics_service import (
    export_organization_analytics_csv,
    get_employee_analytics,
    get_organization_analytics,
    get_superadmin_platform_analytics,
    list_org_employee_activities,
)
from app.services.user_service import get_user_in_organization

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Intelligence"])


@router.get("/employee/me")
def read_my_analytics(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Employee Personal Learning Dashboard backed strictly by session user."""
    return get_employee_analytics(
        db,
        org_id=org.id,
        target_user=current_user,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/organization")
def read_organization_analytics(
    department_id: uuid.UUID | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(require_permission("reports.view")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Organization Admin & Sub Admin Team Intelligence Dashboard."""
    perms = get_effective_permissions(db, current_user)
    include_individuals = (
        current_user.role == UserRole.ORGANIZATION_ADMIN.value
        or "employee.view" in perms
    )
    return get_organization_analytics(
        db,
        org=org,
        department_id=department_id,
        start_date=start_date,
        end_date=end_date,
        include_individual_details=include_individuals,
    )


@router.get("/executive")
def read_executive_analytics(
    department_id: uuid.UUID | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    _: User = Depends(
        require_permission("reports.executive", "reports.view", require_all=False)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Executive Organization Intelligence Dashboard (individual-level PII restricted)."""
    return get_organization_analytics(
        db,
        org=org,
        department_id=department_id,
        start_date=start_date,
        end_date=end_date,
        include_individual_details=False,
    )


@router.get("/employees/{user_id}")
def read_employee_analytics_for_admin(
    user_id: uuid.UUID,
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    current_user: User = Depends(
        require_permission("reports.view", "employee.view", require_all=True)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Inspect a single employee's performance inside the authenticated organization."""
    target = get_user_in_organization(db, org.id, user_id)

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=current_user.id,
            action="EMPLOYEE_ANALYTICS_VIEWED",
            target_type="USER",
            target_id=str(target.id),
            description=f"Viewed performance analytics for {target.email}.",
        )
    )
    db.commit()

    return get_employee_analytics(
        db,
        org_id=org.id,
        target_user=target,
        start_date=start_date,
        end_date=end_date,
    )


@router.get("/activity")
def read_organization_activity_timeline(
    user_id: uuid.UUID | None = Query(default=None),
    department_id: uuid.UUID | None = Query(default=None),
    activity_type: str | None = Query(default=None, max_length=64),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=100),
    _: User = Depends(
        require_permission("reports.view", "employee.view", require_all=True)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Paginated organization learning and assessment activity timeline."""
    items, total = list_org_employee_activities(
        db,
        org_id=org.id,
        user_id=user_id,
        department_id=department_id,
        activity_type=activity_type,
        start_date=start_date,
        end_date=end_date,
        page=page,
        page_size=page_size,
    )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/export")
def export_analytics_csv(
    department_id: uuid.UUID | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    scope: str = Query(default="auto"),
    current_user: User = Depends(require_permission("reports.export")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> Response:
    """Export organization or aggregate intelligence report as CSV."""
    perms = get_effective_permissions(db, current_user)
    can_view_individuals = (
        current_user.role == UserRole.ORGANIZATION_ADMIN.value
        or "employee.view" in perms
    )
    include_individuals = can_view_individuals and scope != "aggregate"

    csv_body = export_organization_analytics_csv(
        db,
        actor=current_user,
        org=org,
        department_id=department_id,
        start_date=start_date,
        end_date=end_date,
        include_individual_details=include_individuals,
    )
    filename = f"velmiq-{org.organization_code.lower()}-analytics.csv"
    return Response(
        content=csv_body,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/platform")
def read_platform_intelligence(
    _: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Superadmin platform-wide aggregated AI maturity & learning overview."""
    return get_superadmin_platform_analytics(db)
