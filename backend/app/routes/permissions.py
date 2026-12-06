"""Routes for reading the granular permission catalog and effective permissions."""

from collections import defaultdict

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_role
from app.models import Permission, User, UserRole
from app.permissions.rbac import get_effective_permissions
from app.schemas.permission import (
    MyPermissionsResponse,
    PermissionCatalogResponse,
    PermissionGroupResponse,
    PermissionItem,
)

router = APIRouter(prefix="/api/permissions", tags=["Permissions"])


@router.get("", response_model=PermissionCatalogResponse)
def get_permission_catalog(
    current_user: User = Depends(
        require_role(UserRole.ORGANIZATION_ADMIN, UserRole.SUB_ADMIN)
    ),
    db: Session = Depends(get_db),
) -> PermissionCatalogResponse:
    """Return grouped granular permissions and the actor's assignable permissions."""
    rows = list(
        db.scalars(
            select(Permission).order_by(
                Permission.permission_group.asc(),
                Permission.permission_name.asc(),
            )
        ).all()
    )

    grouped: dict[str, list[PermissionItem]] = defaultdict(list)
    for row in rows:
        grouped[row.permission_group].append(
            PermissionItem(
                id=row.id,
                permission_name=row.permission_name,
                permission_group=row.permission_group,
                description=row.description,
            )
        )

    effective = get_effective_permissions(db, current_user)
    if current_user.role == UserRole.ORGANIZATION_ADMIN.value:
        assignable = sorted(effective)
    elif "subadmin.create" in effective or "subadmin.update" in effective:
        assignable = sorted(effective)
    else:
        assignable = []

    return PermissionCatalogResponse(
        groups=[
            PermissionGroupResponse(group=group, permissions=items)
            for group, items in grouped.items()
        ],
        assignable_permissions=assignable,
    )


@router.get("/me", response_model=MyPermissionsResponse)
def get_my_permissions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> MyPermissionsResponse:
    """Return the authenticated user's role and effective permissions."""
    return MyPermissionsResponse(
        role=current_user.role,
        permissions=sorted(get_effective_permissions(db, current_user)),
    )
