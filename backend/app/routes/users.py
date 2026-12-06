"""Routes for managing Employees, Sub Admins, delegated permissions, and own profile."""

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.dependencies import (
    get_current_organization,
    get_current_user,
    require_permission,
    require_role,
)
from app.models import Organization, User, UserRole
from app.permissions.rbac import get_effective_permissions
from app.schemas.user import (
    EmployeeCreateRequest,
    PaginatedUsersResponse,
    SelfProfileUpdateRequest,
    SubAdminCreateRequest,
    SubAdminPermissionsUpdateRequest,
    UserResponse,
    UserStatusUpdateRequest,
    UserUpdateRequest,
)
from app.services.invitation_service import dispatch_invitation_email
from app.services.user_service import (
    _authorize_target_management,
    create_employee,
    create_subadmin,
    get_subadmin_permissions,
    get_user_in_organization,
    list_organization_users,
    serialize_user,
    update_organization_user,
    update_organization_user_status,
    update_own_profile,
    update_subadmin_permissions,
)

router = APIRouter(prefix="/api/users", tags=["Users"])
subadmins_router = APIRouter(prefix="/api/subadmins", tags=["Sub Admins"])


@router.get("/me", response_model=UserResponse)
def read_own_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Return the authenticated user's own profile."""
    return serialize_user(db, current_user)


@router.patch("/me", response_model=UserResponse)
def patch_own_profile(
    payload: SelfProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Allow an authenticated user to update only their permitted profile fields."""
    updated = update_own_profile(db, current_user, payload)
    return serialize_user(db, updated)


@router.get("", response_model=PaginatedUsersResponse)
def list_users(
    role: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    department_id: uuid.UUID | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(
        require_role(UserRole.ORGANIZATION_ADMIN, UserRole.SUB_ADMIN)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> PaginatedUsersResponse:
    """List employees (and optionally Sub Admins) within the authenticated organization."""
    if current_user.role == UserRole.ORGANIZATION_ADMIN.value:
        allowed_roles: tuple[str, ...] = (
            UserRole.EMPLOYEE.value,
            UserRole.SUB_ADMIN.value,
            UserRole.ORGANIZATION_ADMIN.value,
        )
    else:
        perms = get_effective_permissions(db, current_user)
        roles_list: list[str] = []
        if "employee.view" in perms:
            roles_list.append(UserRole.EMPLOYEE.value)
        if "subadmin.view" in perms:
            roles_list.append(UserRole.SUB_ADMIN.value)
        if not roles_list:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions to view users.",
            )
        allowed_roles = tuple(roles_list)

    users, total = list_organization_users(
        db,
        org.id,
        allowed_roles=allowed_roles,
        role_filter=role,
        status_filter=status_filter,
        department_id=department_id,
        search=search,
        page=page,
        page_size=page_size,
    )
    return PaginatedUsersResponse(
        items=[serialize_user(db, u) for u in users],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_org_employee(
    payload: EmployeeCreateRequest,
    current_user: User = Depends(require_permission("employee.create")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    """Create a new pending Employee account in the authenticated organization."""
    employee, invitation, raw_token = create_employee(
        db, settings, current_user, org.id, payload
    )
    dispatch_invitation_email(
        db,
        settings,
        user=employee,
        organization_name=org.name,
        invitation=invitation,
        raw_token=raw_token,
    )
    return serialize_user(db, employee)


@router.get("/{user_id}", response_model=UserResponse)
def get_user_detail(
    user_id: uuid.UUID,
    current_user: User = Depends(
        require_role(UserRole.ORGANIZATION_ADMIN, UserRole.SUB_ADMIN)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Retrieve a single user strictly inside the authenticated organization."""
    target = get_user_in_organization(db, org.id, user_id)
    if current_user.role == UserRole.SUB_ADMIN.value:
        if target.role == UserRole.ORGANIZATION_ADMIN.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions.",
            )
        _authorize_target_management(db, current_user, target, action_kind="view")
    return serialize_user(db, target)


@router.patch("/{user_id}", response_model=UserResponse)
def patch_user(
    user_id: uuid.UUID,
    payload: UserUpdateRequest,
    current_user: User = Depends(
        require_role(UserRole.ORGANIZATION_ADMIN, UserRole.SUB_ADMIN)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Update an Employee or Sub Admin inside the authenticated organization."""
    updated = update_organization_user(db, current_user, org.id, user_id, payload)
    return serialize_user(db, updated)


@router.patch("/{user_id}/status", response_model=UserResponse)
def patch_user_status(
    user_id: uuid.UUID,
    payload: UserStatusUpdateRequest,
    current_user: User = Depends(
        require_role(UserRole.ORGANIZATION_ADMIN, UserRole.SUB_ADMIN)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> UserResponse:
    """Activate or deactivate an organization user."""
    updated = update_organization_user_status(
        db, current_user, org.id, user_id, payload.status
    )
    return serialize_user(db, updated)


@subadmins_router.get("", response_model=PaginatedUsersResponse)
def list_subadmins(
    status_filter: str | None = Query(default=None, alias="status"),
    department_id: uuid.UUID | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    _: User = Depends(require_permission("subadmin.view")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> PaginatedUsersResponse:
    """List Sub Admins belonging to the authenticated organization."""
    users, total = list_organization_users(
        db,
        org.id,
        allowed_roles=(UserRole.SUB_ADMIN.value,),
        status_filter=status_filter,
        department_id=department_id,
        search=search,
        page=page,
        page_size=page_size,
    )
    return PaginatedUsersResponse(
        items=[serialize_user(db, u) for u in users],
        total=total,
        page=page,
        page_size=page_size,
    )


@subadmins_router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_org_subadmin(
    payload: SubAdminCreateRequest,
    current_user: User = Depends(require_permission("subadmin.create")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserResponse:
    """Create a pending Sub Admin with delegated permissions."""
    subadmin, invitation, raw_token = create_subadmin(
        db, settings, current_user, org.id, payload
    )
    dispatch_invitation_email(
        db,
        settings,
        user=subadmin,
        organization_name=org.name,
        invitation=invitation,
        raw_token=raw_token,
    )
    return serialize_user(db, subadmin)


@subadmins_router.get("/{user_id}/permissions", response_model=list[str])
def read_subadmin_permissions(
    user_id: uuid.UUID,
    _: User = Depends(require_permission("subadmin.view")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> list[str]:
    """Return delegated permissions for a Sub Admin in the organization."""
    return get_subadmin_permissions(db, org.id, user_id)


@subadmins_router.put("/{user_id}/permissions", response_model=list[str])
def replace_subadmin_permissions(
    user_id: uuid.UUID,
    payload: SubAdminPermissionsUpdateRequest,
    current_user: User = Depends(require_permission("subadmin.update")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> list[str]:
    """Replace delegated permissions for a Sub Admin while preventing escalation."""
    return update_subadmin_permissions(
        db, current_user, org.id, user_id, payload.permissions
    )
