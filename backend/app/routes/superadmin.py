"""Superadmin routes for platform dashboard and organization management."""

import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.dependencies import require_role
from app.models import User, UserRole
from app.schemas.organization import (
    OrganizationAdminSummary,
    OrganizationCreateRequest,
    OrganizationCreateResponse,
    OrganizationDetailResponse,
    OrganizationResponse,
    OrganizationStatusUpdateRequest,
    OrganizationUpdateRequest,
    PaginatedOrganizationsResponse,
    SuperadminDashboardResponse,
    SuperadminPlatformResetRequest,
    SuperadminPlatformResetResponse,
)
from app.services.invitation_service import dispatch_invitation_email
from app.services.organization_service import (
    create_organization_with_admin,
    get_organization_details,
    get_superadmin_dashboard_stats,
    list_organizations,
    update_organization,
    update_organization_status,
)
from app.services.superadmin_service import reset_all_platform_data

router = APIRouter(prefix="/api/superadmin", tags=["Superadmin"])


@router.get("/dashboard", response_model=SuperadminDashboardResponse)
def get_dashboard(
    _: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> SuperadminDashboardResponse:
    """Return platform-wide statistics and recent activity for Superadmin."""
    return get_superadmin_dashboard_stats(db)


@router.post("/platform-reset", response_model=SuperadminPlatformResetResponse)
def post_platform_reset(
    payload: SuperadminPlatformResetRequest,
    current_user: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> SuperadminPlatformResetResponse:
    """Permanently wipe all organizations, org users, and learning data after verification."""
    result = reset_all_platform_data(
        db,
        current_user,
        confirm_phrase=payload.confirm_phrase,
        current_password=payload.current_password,
        acknowledge_irreversible=payload.acknowledge_irreversible,
    )
    return SuperadminPlatformResetResponse(**result)


@router.get("/organizations", response_model=PaginatedOrganizationsResponse)
def get_organizations(
    search: str | None = Query(default=None, max_length=100),
    status_filter: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> PaginatedOrganizationsResponse:
    """List all organizations with search, status filtering, and pagination."""
    orgs, total = list_organizations(
        db,
        search=search,
        status_filter=status_filter,
        page=page,
        page_size=page_size,
    )
    return PaginatedOrganizationsResponse(
        items=[
            OrganizationResponse(
                id=o.id,
                name=o.name,
                organization_code=o.organization_code,
                official_email=o.official_email,
                contact_number=o.contact_number,
                address=o.address,
                status=o.status,
                created_at=o.created_at,
                updated_at=o.updated_at,
            )
            for o in orgs
        ],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post(
    "/organizations",
    response_model=OrganizationCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_organization(
    payload: OrganizationCreateRequest,
    current_user: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> OrganizationCreateResponse:
    """Create a new organization and its first pending Organization Admin."""
    org, admin_user, invitation, raw_token = create_organization_with_admin(
        db, settings, current_user, payload
    )
    invitation = dispatch_invitation_email(
        db,
        settings,
        user=admin_user,
        organization_name=org.name,
        invitation=invitation,
        raw_token=raw_token,
    )
    return OrganizationCreateResponse(
        organization=OrganizationResponse(
            id=org.id,
            name=org.name,
            organization_code=org.organization_code,
            official_email=org.official_email,
            contact_number=org.contact_number,
            address=org.address,
            status=org.status,
            created_at=org.created_at,
            updated_at=org.updated_at,
        ),
        admin=OrganizationAdminSummary(
            id=admin_user.id,
            full_name=admin_user.full_name,
            email=admin_user.email,
            employee_id=admin_user.employee_id,
            status=admin_user.status,
            is_verified=admin_user.is_verified,
            latest_invitation_id=invitation.id,
            invitation_delivery_status=invitation.delivery_status,
            invitation_expires_at=invitation.expires_at,
        ),
        invitation_id=invitation.id,
        invitation_delivery_status=invitation.delivery_status,
        invitation_expires_at=invitation.expires_at,
    )


@router.get("/organizations/{org_id}", response_model=OrganizationDetailResponse)
def get_organization_detail(
    org_id: uuid.UUID,
    _: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> OrganizationDetailResponse:
    """Retrieve organization details, counts, and primary Organization Admin details."""
    return get_organization_details(db, org_id)


@router.patch("/organizations/{org_id}", response_model=OrganizationResponse)
def patch_organization(
    org_id: uuid.UUID,
    payload: OrganizationUpdateRequest,
    current_user: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> OrganizationResponse:
    """Update organization details as Superadmin."""
    org = update_organization(db, current_user, org_id, payload)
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


@router.patch("/organizations/{org_id}/status", response_model=OrganizationResponse)
def patch_organization_status(
    org_id: uuid.UUID,
    payload: OrganizationStatusUpdateRequest,
    current_user: User = Depends(require_role(UserRole.SUPERADMIN)),
    db: Session = Depends(get_db),
) -> OrganizationResponse:
    """Activate, deactivate, or suspend an organization."""
    org = update_organization_status(db, current_user, org_id, payload.status)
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
