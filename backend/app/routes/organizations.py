"""Organization-scoped routes for viewing and updating the current tenant."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import (
    get_current_organization,
    require_permission,
    require_role,
)
from app.models import Organization, User, UserRole
from app.schemas.organization import (
    OrganizationResponse,
    OrganizationSettingsUpdateRequest,
)
from app.schemas.user import OrganizationDashboardResponse
from app.services.organization_service import update_own_organization_settings
from app.services.user_service import get_organization_dashboard_stats

router = APIRouter(prefix="/api/organization", tags=["Organization"])


@router.get("", response_model=OrganizationResponse)
def read_own_organization(
    _: User = Depends(require_permission("organization.view")),
    org: Organization = Depends(get_current_organization),
) -> OrganizationResponse:
    """Return details for the authenticated user's organization."""
    return OrganizationResponse(
        id=org.id,
        name=org.name,
        organization_code=org.organization_code,
        official_email=org.official_email,
        contact_number=org.contact_number,
        address=org.address,
        status=org.status,
        created_at=org.created_at,
        updated_at=org.updated_at,
    )


@router.patch("", response_model=OrganizationResponse)
def update_own_organization(
    payload: OrganizationSettingsUpdateRequest,
    current_user: User = Depends(require_permission("organization.update")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> OrganizationResponse:
    """Update permitted settings for the authenticated user's organization."""
    updated = update_own_organization_settings(db, current_user, org, payload)
    return OrganizationResponse(
        id=updated.id,
        name=updated.name,
        organization_code=updated.organization_code,
        official_email=updated.official_email,
        contact_number=updated.contact_number,
        address=updated.address,
        status=updated.status,
        created_at=updated.created_at,
        updated_at=updated.updated_at,
    )


@router.get("/dashboard", response_model=OrganizationDashboardResponse)
def get_organization_dashboard(
    _: User = Depends(require_role(UserRole.ORGANIZATION_ADMIN, UserRole.SUB_ADMIN)),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> OrganizationDashboardResponse:
    """Return real-time statistics for Organization Admin / Sub Admin dashboards."""
    return get_organization_dashboard_stats(db, org)
