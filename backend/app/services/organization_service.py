"""Organization, Department, and Superadmin organization-management services."""

from datetime import datetime, timezone
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.tenant import set_rls_tenant_context
from app.models import (
    AuditLog,
    Department,
    Organization,
    OrganizationStatus,
    User,
    UserRole,
    UserSession,
    UserStatus,
)
from app.schemas.organization import (
    DepartmentCreateRequest,
    DepartmentUpdateRequest,
    OrganizationAdminSummary,
    OrganizationCreateRequest,
    OrganizationDetailResponse,
    OrganizationResponse,
    OrganizationSettingsUpdateRequest,
    OrganizationUpdateRequest,
    SuperadminActivityItem,
    SuperadminDashboardResponse,
)
from app.services.invitation_service import (
    get_latest_invitation_for_user,
    issue_invitation_token,
)


def _to_org_response(org: Organization) -> OrganizationResponse:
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


def create_organization_with_admin(
    db: Session,
    settings: Settings,
    actor: User,
    payload: OrganizationCreateRequest,
) -> tuple[Organization, User, object, str]:
    """Atomically create an organization, its first Organization Admin, and an invitation."""
    if payload.status == OrganizationStatus.SUSPENDED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New organizations cannot be created in SUSPENDED status.",
        )

    existing_org = db.scalar(
        select(Organization).where(
            Organization.organization_code == payload.organization_code
        )
    )
    if existing_org is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Organization code already exists.",
        )

    try:
        org = Organization(
            name=payload.name,
            organization_code=payload.organization_code,
            official_email=payload.official_email,
            contact_number=payload.contact_number.strip()
            if payload.contact_number
            else None,
            address=payload.address.strip() if payload.address else None,
            status=payload.status.value,
        )
        db.add(org)
        db.flush()

        admin_user = User(
            organization_id=org.id,
            full_name=payload.admin_full_name,
            email=payload.admin_email,
            employee_id=payload.admin_employee_id,
            password_hash=None,
            role=UserRole.ORGANIZATION_ADMIN.value,
            designation="Organization Administrator",
            status=UserStatus.PENDING.value,
            is_verified=False,
            created_by=actor.id,
        )
        db.add(admin_user)
        db.flush()

        invitation, raw_token = issue_invitation_token(
            db, settings, admin_user, created_by=actor.id
        )

        db.add(
            AuditLog(
                organization_id=org.id,
                actor_user_id=actor.id,
                action="ORGANIZATION_CREATED",
                target_type="ORGANIZATION",
                target_id=str(org.id),
                description=(
                    f"Created organization {org.name} ({org.organization_code}) "
                    f"with Organization Admin {admin_user.email}."
                ),
                metadata_json={"admin_user_id": str(admin_user.id)},
            )
        )
        db.commit()
        db.refresh(org)
        db.refresh(admin_user)
        db.refresh(invitation)

        if org.status == OrganizationStatus.ACTIVE.value:
            from app.services.seed_service import seed_organization_curriculum

            set_rls_tenant_context(db, organization_id=org.id, is_superadmin=True)
            seed_organization_curriculum(
                db,
                org_id=org.id,
                actor=admin_user,
                assign_to_employees=False,
            )

        return org, admin_user, invitation, raw_token
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise


def list_organizations(
    db: Session,
    *,
    search: str | None = None,
    status_filter: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[Organization], int]:
    """List organizations with search, status filtering, and pagination."""
    stmt = select(Organization)
    count_stmt = select(func.count(Organization.id))

    if search and search.strip():
        term = f"%{search.strip()}%"
        cond = or_(
            Organization.name.ilike(term),
            Organization.organization_code.ilike(term),
            Organization.official_email.ilike(term),
        )
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)

    if status_filter and status_filter.strip():
        normalized = status_filter.strip().upper()
        stmt = stmt.where(Organization.status == normalized)
        count_stmt = count_stmt.where(Organization.status == normalized)

    total = db.scalar(count_stmt) or 0
    items = list(
        db.scalars(
            stmt.order_by(Organization.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return items, total


def get_organization_details(
    db: Session, org_id: uuid.UUID
) -> OrganizationDetailResponse:
    """Return full organization details, stats, and Organization Admin summaries."""
    org = db.scalar(select(Organization).where(Organization.id == org_id))
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    total_users = (
        db.scalar(
            select(func.count(User.id)).where(User.organization_id == org.id)
        )
        or 0
    )
    active_users = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.status == UserStatus.ACTIVE.value,
            )
        )
        or 0
    )
    pending_users = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.status == UserStatus.PENDING.value,
            )
        )
        or 0
    )
    subadmin_count = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.role == UserRole.SUB_ADMIN.value,
            )
        )
        or 0
    )
    department_count = (
        db.scalar(
            select(func.count(Department.id)).where(
                Department.organization_id == org.id
            )
        )
        or 0
    )

    admin_rows = list(
        db.scalars(
            select(User)
            .where(
                User.organization_id == org.id,
                User.role == UserRole.ORGANIZATION_ADMIN.value,
            )
            .order_by(User.created_at.asc())
        ).all()
    )

    admins: list[OrganizationAdminSummary] = []
    for admin in admin_rows:
        inv = get_latest_invitation_for_user(db, admin.id)
        admins.append(
            OrganizationAdminSummary(
                id=admin.id,
                full_name=admin.full_name,
                email=admin.email,
                employee_id=admin.employee_id,
                status=admin.status,
                is_verified=admin.is_verified,
                latest_invitation_id=inv.id if inv else None,
                invitation_delivery_status=inv.delivery_status if inv else None,
                invitation_expires_at=inv.expires_at if inv else None,
            )
        )

    return OrganizationDetailResponse(
        **_to_org_response(org).model_dump(),
        total_users=total_users,
        active_users=active_users,
        pending_users=pending_users,
        subadmin_count=subadmin_count,
        department_count=department_count,
        admins=admins,
    )


def update_organization(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    payload: OrganizationUpdateRequest,
) -> Organization:
    """Update organization details as Superadmin."""
    org = db.scalar(select(Organization).where(Organization.id == org_id))
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    if payload.name is not None:
        org.name = payload.name
    if payload.official_email is not None:
        org.official_email = payload.official_email
    if payload.contact_number is not None:
        org.contact_number = payload.contact_number.strip() or None
    if payload.address is not None:
        org.address = payload.address.strip() or None

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=actor.id,
            action="ORGANIZATION_UPDATED",
            target_type="ORGANIZATION",
            target_id=str(org.id),
            description=f"Superadmin updated organization {org.name}.",
        )
    )
    db.commit()
    db.refresh(org)
    return org


def update_organization_status(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    new_status: OrganizationStatus,
) -> Organization:
    """Activate, deactivate, or suspend an organization and revoke sessions if inactive."""
    org = db.scalar(select(Organization).where(Organization.id == org_id))
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    previous_status = org.status
    org.status = new_status.value

    if new_status in (OrganizationStatus.INACTIVE, OrganizationStatus.SUSPENDED):
        now = datetime.now(timezone.utc)
        db.execute(
            update(UserSession)
            .where(
                UserSession.organization_id == org.id,
                UserSession.revoked_at.is_(None),
            )
            .values(revoked_at=now)
        )

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=actor.id,
            action="ORGANIZATION_STATUS_UPDATED",
            target_type="ORGANIZATION",
            target_id=str(org.id),
            description=(
                f"Organization {org.name} status changed from {previous_status} to {org.status}."
            ),
            metadata_json={"previous_status": previous_status, "new_status": org.status},
        )
    )
    db.commit()
    db.refresh(org)
    return org


def get_superadmin_dashboard_stats(db: Session) -> SuperadminDashboardResponse:
    """Aggregate platform-wide counts and recent activity for Superadmin."""
    total_orgs = db.scalar(select(func.count(Organization.id))) or 0
    active_orgs = (
        db.scalar(
            select(func.count(Organization.id)).where(
                Organization.status == OrganizationStatus.ACTIVE.value
            )
        )
        or 0
    )
    inactive_orgs = (
        db.scalar(
            select(func.count(Organization.id)).where(
                Organization.status == OrganizationStatus.INACTIVE.value
            )
        )
        or 0
    )
    suspended_orgs = (
        db.scalar(
            select(func.count(Organization.id)).where(
                Organization.status == OrganizationStatus.SUSPENDED.value
            )
        )
        or 0
    )

    total_users = (
        db.scalar(
            select(func.count(User.id)).where(
                User.role != UserRole.SUPERADMIN.value
            )
        )
        or 0
    )
    active_users = (
        db.scalar(
            select(func.count(User.id)).where(
                User.role != UserRole.SUPERADMIN.value,
                User.status == UserStatus.ACTIVE.value,
            )
        )
        or 0
    )
    pending_users = (
        db.scalar(
            select(func.count(User.id)).where(
                User.role != UserRole.SUPERADMIN.value,
                User.status == UserStatus.PENDING.value,
            )
        )
        or 0
    )

    recent_logs = list(
        db.scalars(
            select(AuditLog).order_by(AuditLog.timestamp.desc()).limit(15)
        ).all()
    )

    return SuperadminDashboardResponse(
        total_organizations=total_orgs,
        active_organizations=active_orgs,
        inactive_organizations=inactive_orgs,
        suspended_organizations=suspended_orgs,
        total_users=total_users,
        active_users=active_users,
        pending_users=pending_users,
        recent_activity=[
            SuperadminActivityItem(
                id=log.id,
                organization_id=log.organization_id,
                action=log.action,
                target_type=log.target_type,
                target_id=log.target_id,
                description=log.description,
                timestamp=log.timestamp,
            )
            for log in recent_logs
        ],
    )


def update_own_organization_settings(
    db: Session,
    actor: User,
    org: Organization,
    payload: OrganizationSettingsUpdateRequest,
) -> Organization:
    """Update permitted settings for the authenticated user's organization."""
    if payload.name is not None:
        org.name = payload.name
    if payload.official_email is not None:
        org.official_email = payload.official_email
    if payload.contact_number is not None:
        org.contact_number = payload.contact_number.strip() or None
    if payload.address is not None:
        org.address = payload.address.strip() or None

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=actor.id,
            action="ORGANIZATION_SETTINGS_UPDATED",
            target_type="ORGANIZATION",
            target_id=str(org.id),
            description=f"Organization settings updated by {actor.email}.",
        )
    )
    db.commit()
    db.refresh(org)
    return org


def list_departments(db: Session, org_id: uuid.UUID) -> list[Department]:
    """List departments scoped strictly to org_id."""
    return list(
        db.scalars(
            select(Department)
            .where(Department.organization_id == org_id)
            .order_by(Department.name.asc())
        ).all()
    )


def create_department(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    payload: DepartmentCreateRequest,
) -> Department:
    """Create a department inside the actor's organization."""
    existing = db.scalar(
        select(Department).where(
            Department.organization_id == org_id,
            func.lower(Department.name) == payload.name.lower(),
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A department with this name already exists in your organization.",
        )

    dept = Department(
        organization_id=org_id,
        name=payload.name,
        description=payload.description.strip() if payload.description else None,
        is_active=True,
    )
    db.add(dept)
    db.flush()

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=actor.id,
            action="DEPARTMENT_CREATED",
            target_type="DEPARTMENT",
            target_id=str(dept.id),
            description=f"Created department {dept.name}.",
        )
    )
    db.commit()
    db.refresh(dept)
    return dept


def update_department(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    department_id: uuid.UUID,
    payload: DepartmentUpdateRequest,
) -> Department:
    """Update a department scoped strictly to org_id."""
    dept = db.scalar(
        select(Department).where(
            Department.id == department_id,
            Department.organization_id == org_id,
        )
    )
    if dept is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    if payload.name is not None and payload.name.lower() != dept.name.lower():
        conflict = db.scalar(
            select(Department).where(
                Department.organization_id == org_id,
                func.lower(Department.name) == payload.name.lower(),
                Department.id != dept.id,
            )
        )
        if conflict is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A department with this name already exists in your organization.",
            )
        dept.name = payload.name

    if payload.description is not None:
        dept.description = payload.description.strip() or None
    if payload.is_active is not None:
        dept.is_active = payload.is_active

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=actor.id,
            action="DEPARTMENT_UPDATED",
            target_type="DEPARTMENT",
            target_id=str(dept.id),
            description=f"Updated department {dept.name}.",
        )
    )
    db.commit()
    db.refresh(dept)
    return dept


def delete_department(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    department_id: uuid.UUID,
) -> None:
    """Delete a department scoped strictly to org_id."""
    dept = db.scalar(
        select(Department).where(
            Department.id == department_id,
            Department.organization_id == org_id,
        )
    )
    if dept is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found.",
        )

    dept_name = dept.name
    db.delete(dept)
    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=actor.id,
            action="DEPARTMENT_DELETED",
            target_type="DEPARTMENT",
            target_id=str(department_id),
            description=f"Deleted department {dept_name}.",
        )
    )
    db.commit()
