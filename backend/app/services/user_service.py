"""Employee, Sub Admin, permission assignment, and profile services."""

import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.config import Settings
from app.models import (
    AuditLog,
    Department,
    Organization,
    User,
    UserPermission,
    UserRole,
    UserStatus,
)
from app.permissions.rbac import (
    can_actor_create_role,
    get_effective_permissions,
    validate_permission_delegation,
)
from app.schemas.user import (
    EmployeeCreateRequest,
    OrganizationDashboardResponse,
    SelfProfileUpdateRequest,
    SubAdminCreateRequest,
    UserResponse,
    UserUpdateRequest,
)
from app.services.auth_service import revoke_all_user_sessions
from app.services.invitation_service import (
    get_latest_invitation_for_user,
    issue_invitation_token,
)


def _validate_department_in_org(
    db: Session, org_id: uuid.UUID, department_id: uuid.UUID | None
) -> Department | None:
    if department_id is None:
        return None
    dept = db.scalar(
        select(Department).where(
            Department.id == department_id,
            Department.organization_id == org_id,
        )
    )
    if dept is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department does not exist in your organization.",
        )
    return dept


def _check_unique_org_user(
    db: Session,
    org_id: uuid.UUID,
    *,
    email: str | None = None,
    employee_id: str | None = None,
    exclude_user_id: uuid.UUID | None = None,
) -> None:
    if email:
        stmt = select(User).where(
            User.organization_id == org_id, User.email == email
        )
        if exclude_user_id is not None:
            stmt = stmt.where(User.id != exclude_user_id)
        if db.scalar(stmt) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email already exists in your organization.",
            )

    if employee_id:
        stmt = select(User).where(
            User.organization_id == org_id, User.employee_id == employee_id
        )
        if exclude_user_id is not None:
            stmt = stmt.where(User.id != exclude_user_id)
        if db.scalar(stmt) is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="This Employee/Admin ID is already assigned in your organization.",
            )


def serialize_user(db: Session, user: User) -> UserResponse:
    """Convert a User ORM instance into a UserResponse with department and invitation metadata."""
    dept_name = user.department.name if user.department is not None else None
    inv = get_latest_invitation_for_user(db, user.id)
    perms = (
        sorted(get_effective_permissions(db, user))
        if user.role == UserRole.SUB_ADMIN.value
        else []
    )
    return UserResponse(
        id=user.id,
        organization_id=user.organization_id,
        full_name=user.full_name,
        email=user.email,
        employee_id=user.employee_id,
        role=user.role,
        department_id=user.department_id,
        department_name=dept_name,
        designation=user.designation,
        status=user.status,
        is_verified=user.is_verified,
        permissions=perms,
        latest_invitation_id=inv.id if inv else None,
        invitation_delivery_status=inv.delivery_status if inv else None,
        created_at=user.created_at,
        updated_at=user.updated_at,
    )


def list_organization_users(
    db: Session,
    org_id: uuid.UUID,
    *,
    allowed_roles: tuple[str, ...],
    role_filter: str | None = None,
    status_filter: str | None = None,
    department_id: uuid.UUID | None = None,
    search: str | None = None,
    page: int = 1,
    page_size: int = 20,
) -> tuple[list[User], int]:
    """List users strictly scoped to org_id and actor's viewable roles."""
    stmt = (
        select(User)
        .options(selectinload(User.department))
        .where(
            User.organization_id == org_id,
            User.role.in_(allowed_roles),
        )
    )
    count_stmt = select(func.count(User.id)).where(
        User.organization_id == org_id,
        User.role.in_(allowed_roles),
    )

    if role_filter:
        normalized_role = role_filter.strip().upper()
        if normalized_role not in allowed_roles:
            return [], 0
        stmt = stmt.where(User.role == normalized_role)
        count_stmt = count_stmt.where(User.role == normalized_role)

    if status_filter:
        normalized_status = status_filter.strip().upper()
        stmt = stmt.where(User.status == normalized_status)
        count_stmt = count_stmt.where(User.status == normalized_status)

    if department_id is not None:
        stmt = stmt.where(User.department_id == department_id)
        count_stmt = count_stmt.where(User.department_id == department_id)

    if search and search.strip():
        term = f"%{search.strip()}%"
        cond = or_(
            User.full_name.ilike(term),
            User.email.ilike(term),
            User.employee_id.ilike(term),
        )
        stmt = stmt.where(cond)
        count_stmt = count_stmt.where(cond)

    total = db.scalar(count_stmt) or 0
    users = list(
        db.scalars(
            stmt.order_by(User.created_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )
    return users, total


def get_user_in_organization(
    db: Session, org_id: uuid.UUID, user_id: uuid.UUID
) -> User:
    """Fetch a non-superadmin user strictly scoped to org_id."""
    user = db.scalar(
        select(User)
        .options(selectinload(User.department))
        .where(
            User.id == user_id,
            User.organization_id == org_id,
            User.role != UserRole.SUPERADMIN.value,
        )
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found.",
        )
    return user


def create_employee(
    db: Session,
    settings: Settings,
    actor: User,
    org_id: uuid.UUID,
    payload: EmployeeCreateRequest,
) -> tuple[User, object, str]:
    """Create a pending Employee account and issue an activation token."""
    if not can_actor_create_role(db, actor, UserRole.EMPLOYEE.value):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create employees.",
        )

    _validate_department_in_org(db, org_id, payload.department_id)
    _check_unique_org_user(
        db, org_id, email=payload.email, employee_id=payload.employee_id
    )

    try:
        employee = User(
            organization_id=org_id,
            full_name=payload.full_name,
            email=payload.email,
            employee_id=payload.employee_id,
            password_hash=None,
            role=UserRole.EMPLOYEE.value,
            department_id=payload.department_id,
            designation=payload.designation.strip() if payload.designation else None,
            status=UserStatus.PENDING.value,
            is_verified=False,
            created_by=actor.id,
        )
        db.add(employee)
        db.flush()

        invitation, raw_token = issue_invitation_token(
            db, settings, employee, created_by=actor.id
        )

        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="EMPLOYEE_CREATED",
                target_type="USER",
                target_id=str(employee.id),
                description=f"Created pending employee {employee.email} ({employee.employee_id}).",
            )
        )
        db.commit()
        db.refresh(employee)
        db.refresh(invitation)
        return employee, invitation, raw_token
    except Exception:
        db.rollback()
        raise


def create_subadmin(
    db: Session,
    settings: Settings,
    actor: User,
    org_id: uuid.UUID,
    payload: SubAdminCreateRequest,
) -> tuple[User, object, str]:
    """Create a pending Sub Admin with validated delegated permissions."""
    if not can_actor_create_role(db, actor, UserRole.SUB_ADMIN.value):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to create Sub Admins.",
        )

    resolved_permissions = validate_permission_delegation(
        db, actor, payload.permissions
    )
    _validate_department_in_org(db, org_id, payload.department_id)
    _check_unique_org_user(
        db, org_id, email=payload.email, employee_id=payload.employee_id
    )

    try:
        subadmin = User(
            organization_id=org_id,
            full_name=payload.full_name,
            email=payload.email,
            employee_id=payload.employee_id,
            password_hash=None,
            role=UserRole.SUB_ADMIN.value,
            department_id=payload.department_id,
            designation=payload.designation.strip() if payload.designation else None,
            status=UserStatus.PENDING.value,
            is_verified=False,
            created_by=actor.id,
        )
        db.add(subadmin)
        db.flush()

        for perm in resolved_permissions:
            db.add(
                UserPermission(
                    user_id=subadmin.id,
                    permission_id=perm.id,
                    granted_by=actor.id,
                )
            )

        invitation, raw_token = issue_invitation_token(
            db, settings, subadmin, created_by=actor.id
        )

        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="SUBADMIN_CREATED",
                target_type="USER",
                target_id=str(subadmin.id),
                description=f"Created pending Sub Admin {subadmin.email} ({subadmin.employee_id}).",
                metadata_json={
                    "permissions": [p.permission_name for p in resolved_permissions]
                },
            )
        )
        db.commit()
        db.refresh(subadmin)
        db.refresh(invitation)
        return subadmin, invitation, raw_token
    except Exception:
        db.rollback()
        raise


def _authorize_target_management(
    db: Session, actor: User, target: User, *, action_kind: str
) -> None:
    """Enforce role hierarchy and granular permission checks on target user management."""
    if target.role == UserRole.ORGANIZATION_ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization Admin accounts cannot be modified through this endpoint.",
        )

    if actor.role == UserRole.ORGANIZATION_ADMIN.value:
        return

    if actor.role != UserRole.SUB_ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions.",
        )

    if target.id == actor.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Sub Admins cannot modify their own administrative status or account here.",
        )

    actor_perms = get_effective_permissions(db, actor)
    if target.role == UserRole.EMPLOYEE.value:
        required = {
            "view": "employee.view",
            "update": "employee.update",
            "activate": "employee.activate",
            "deactivate": "employee.deactivate",
        }[action_kind]
    elif target.role == UserRole.SUB_ADMIN.value:
        required = {
            "view": "subadmin.view",
            "update": "subadmin.update",
            "activate": "subadmin.update",
            "deactivate": "subadmin.deactivate",
        }[action_kind]
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Unauthorized target role.",
        )

    if required not in actor_perms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Missing required permission: {required}",
        )


def update_organization_user(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    payload: UserUpdateRequest,
) -> User:
    """Update an Employee or Sub Admin profile within the organization."""
    target = get_user_in_organization(db, org_id, user_id)
    _authorize_target_management(db, actor, target, action_kind="update")

    if payload.department_id is not None:
        _validate_department_in_org(db, org_id, payload.department_id)

    _check_unique_org_user(
        db,
        org_id,
        email=payload.email,
        employee_id=payload.employee_id,
        exclude_user_id=target.id,
    )

    if payload.full_name is not None:
        target.full_name = payload.full_name
    if payload.employee_id is not None:
        target.employee_id = payload.employee_id
    if payload.email is not None:
        target.email = payload.email
    if "department_id" in payload.model_fields_set:
        target.department_id = payload.department_id
    if payload.designation is not None:
        target.designation = payload.designation.strip() or None

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=actor.id,
            action="USER_UPDATED",
            target_type="USER",
            target_id=str(target.id),
            description=f"Updated account details for {target.email}.",
        )
    )
    db.commit()
    db.refresh(target)
    return target


def update_organization_user_status(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    new_status: UserStatus,
) -> User:
    """Activate or deactivate an organization user and revoke sessions on deactivation."""
    target = get_user_in_organization(db, org_id, user_id)
    if target.id == actor.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own account status.",
        )

    if new_status == UserStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Accounts cannot be manually reverted to PENDING.",
        )

    action_kind = (
        "activate" if new_status == UserStatus.ACTIVE else "deactivate"
    )
    _authorize_target_management(db, actor, target, action_kind=action_kind)

    if new_status == UserStatus.ACTIVE and (
        not target.is_verified or not target.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Pending accounts must be activated by the user via their invitation link.",
        )

    previous_status = target.status
    target.status = new_status.value

    if new_status in (UserStatus.DEACTIVATED, UserStatus.SUSPENDED):
        revoke_all_user_sessions(db, target.id)

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=actor.id,
            action="USER_STATUS_UPDATED",
            target_type="USER",
            target_id=str(target.id),
            description=(
                f"Changed status of {target.email} from {previous_status} to {target.status}."
            ),
            metadata_json={"previous_status": previous_status, "new_status": target.status},
        )
    )
    db.commit()
    db.refresh(target)
    return target


def get_subadmin_permissions(
    db: Session, org_id: uuid.UUID, user_id: uuid.UUID
) -> list[str]:
    """Return assigned permissions for a Sub Admin in org_id."""
    target = get_user_in_organization(db, org_id, user_id)
    if target.role != UserRole.SUB_ADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Target user is not a Sub Admin.",
        )
    return sorted(get_effective_permissions(db, target))


def update_subadmin_permissions(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    requested_permissions: list[str],
) -> list[str]:
    """Replace delegated permissions for a Sub Admin while enforcing anti-escalation rules."""
    target = get_user_in_organization(db, org_id, user_id)
    resolved = validate_permission_delegation(
        db, actor, requested_permissions, target_user=target
    )

    try:
        existing_rows = list(
            db.scalars(
                select(UserPermission).where(UserPermission.user_id == target.id)
            ).all()
        )
        for row in existing_rows:
            db.delete(row)
        db.flush()

        for perm in resolved:
            db.add(
                UserPermission(
                    user_id=target.id,
                    permission_id=perm.id,
                    granted_by=actor.id,
                )
            )

        assigned_names = [p.permission_name for p in resolved]
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="SUBADMIN_PERMISSIONS_UPDATED",
                target_type="USER",
                target_id=str(target.id),
                description=f"Updated delegated permissions for Sub Admin {target.email}.",
                metadata_json={"permissions": assigned_names},
            )
        )
        db.commit()
        return sorted(assigned_names)
    except Exception:
        db.rollback()
        raise


def update_own_profile(
    db: Session, current_user: User, payload: SelfProfileUpdateRequest
) -> User:
    """Allow an authenticated user to update only their permitted profile fields."""
    if payload.full_name is not None:
        current_user.full_name = payload.full_name
    if payload.designation is not None:
        current_user.designation = payload.designation.strip() or None

    db.add(
        AuditLog(
            organization_id=current_user.organization_id,
            actor_user_id=current_user.id,
            action="PROFILE_UPDATED",
            target_type="USER",
            target_id=str(current_user.id),
            description=f"User {current_user.email} updated their profile.",
        )
    )
    db.commit()
    db.refresh(current_user)
    return current_user


def get_organization_dashboard_stats(
    db: Session, org: Organization
) -> OrganizationDashboardResponse:
    """Compute real-time tenant statistics for the organization dashboard."""
    total_employees = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.role == UserRole.EMPLOYEE.value,
            )
        )
        or 0
    )
    active_employees = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.role == UserRole.EMPLOYEE.value,
                User.status == UserStatus.ACTIVE.value,
            )
        )
        or 0
    )
    pending_employees = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.role == UserRole.EMPLOYEE.value,
                User.status == UserStatus.PENDING.value,
            )
        )
        or 0
    )
    deactivated_employees = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.role == UserRole.EMPLOYEE.value,
                User.status == UserStatus.DEACTIVATED.value,
            )
        )
        or 0
    )
    total_subadmins = (
        db.scalar(
            select(func.count(User.id)).where(
                User.organization_id == org.id,
                User.role == UserRole.SUB_ADMIN.value,
            )
        )
        or 0
    )
    total_departments = (
        db.scalar(
            select(func.count(Department.id)).where(
                Department.organization_id == org.id
            )
        )
        or 0
    )

    return OrganizationDashboardResponse(
        organization_id=org.id,
        organization_name=org.name,
        organization_code=org.organization_code,
        total_employees=total_employees,
        active_employees=active_employees,
        pending_employees=pending_employees,
        deactivated_employees=deactivated_employees,
        total_subadmins=total_subadmins,
        total_departments=total_departments,
    )
