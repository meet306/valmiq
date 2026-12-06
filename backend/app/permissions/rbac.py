"""Granular permission catalog, seeding, and anti-escalation RBAC rules."""

from dataclasses import dataclass

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models import Permission, User, UserPermission, UserRole


@dataclass(frozen=True)
class PermissionDefinition:
    """Immutable definition for a system-recognized granular permission."""

    name: str
    group: str
    description: str


PERMISSION_CATALOG: tuple[PermissionDefinition, ...] = (
    # EMPLOYEE
    PermissionDefinition("employee.view", "EMPLOYEE", "View organization employees"),
    PermissionDefinition("employee.create", "EMPLOYEE", "Create employee accounts"),
    PermissionDefinition("employee.update", "EMPLOYEE", "Update employee details"),
    PermissionDefinition("employee.activate", "EMPLOYEE", "Activate employee accounts"),
    PermissionDefinition(
        "employee.deactivate", "EMPLOYEE", "Deactivate employee accounts"
    ),
    # SUB ADMIN
    PermissionDefinition("subadmin.view", "SUB_ADMIN", "View Sub Admin accounts"),
    PermissionDefinition("subadmin.create", "SUB_ADMIN", "Create Sub Admin accounts"),
    PermissionDefinition(
        "subadmin.update",
        "SUB_ADMIN",
        "Update Sub Admin details and delegated permissions",
    ),
    PermissionDefinition(
        "subadmin.deactivate", "SUB_ADMIN", "Deactivate Sub Admin accounts"
    ),
    # DEPARTMENT
    PermissionDefinition("department.view", "DEPARTMENT", "View departments"),
    PermissionDefinition("department.create", "DEPARTMENT", "Create departments"),
    PermissionDefinition("department.update", "DEPARTMENT", "Update departments"),
    PermissionDefinition("department.delete", "DEPARTMENT", "Delete departments"),
    # REPORTS
    PermissionDefinition("reports.view", "REPORTS", "View organization reports and analytics"),
    PermissionDefinition("reports.export", "REPORTS", "Export organization reports"),
    PermissionDefinition(
        "reports.executive",
        "REPORTS",
        "View Executive Organization Intelligence dashboard",
    ),
    # ASSESSMENT
    PermissionDefinition("assessment.view", "ASSESSMENT", "View assessments"),
    PermissionDefinition(
        "assessment.assign", "ASSESSMENT", "Assign assessments to employees"
    ),
    PermissionDefinition(
        "assessment.manage", "ASSESSMENT", "Manage assessment configuration"
    ),
    # TRAINING
    PermissionDefinition("training.view", "TRAINING", "View training modules"),
    PermissionDefinition(
        "training.assign", "TRAINING", "Assign training to employees"
    ),
    PermissionDefinition("training.manage", "TRAINING", "Manage training programs"),
    # ORGANIZATION
    PermissionDefinition(
        "organization.view", "ORGANIZATION", "View organization details and settings"
    ),
    PermissionDefinition(
        "organization.update", "ORGANIZATION", "Update permitted organization settings"
    ),
)

ALL_PERMISSION_NAMES: frozenset[str] = frozenset(p.name for p in PERMISSION_CATALOG)


def seed_permissions(db: Session) -> int:
    """Idempotently ensure all catalog permissions exist in the database."""
    existing_names = set(db.scalars(select(Permission.permission_name)).all())
    added = 0
    for item in PERMISSION_CATALOG:
        if item.name not in existing_names:
            db.add(
                Permission(
                    permission_name=item.name,
                    permission_group=item.group,
                    description=item.description,
                )
            )
            added += 1
    if added:
        db.commit()
    return added


def get_effective_permissions(db: Session, user: User) -> set[str]:
    """Return the effective organization permission set for a user."""
    if user.organization_id is None:
        return set()

    if user.role == UserRole.ORGANIZATION_ADMIN.value:
        return set(ALL_PERMISSION_NAMES)

    if user.role == UserRole.SUB_ADMIN.value:
        stmt = (
            select(UserPermission)
            .options(selectinload(UserPermission.permission))
            .where(UserPermission.user_id == user.id)
        )
        rows = db.scalars(stmt).all()
        return {
            row.permission.permission_name
            for row in rows
            if row.permission is not None
        }

    return set()


def user_has_permissions(
    db: Session,
    user: User,
    required_permissions: tuple[str, ...],
    *,
    require_all: bool = True,
) -> bool:
    """Check whether an authenticated user holds the required organization permissions."""
    if user.organization_id is None:
        return False

    if user.role == UserRole.ORGANIZATION_ADMIN.value:
        return True

    if user.role != UserRole.SUB_ADMIN.value:
        return False

    held = get_effective_permissions(db, user)
    if require_all:
        return all(perm in held for perm in required_permissions)
    return any(perm in held for perm in required_permissions)


def can_actor_create_role(
    db: Session, actor: User, target_role: str
) -> bool:
    """Verify whether an actor may create a user with target_role inside their org."""
    if actor.organization_id is None:
        return False

    if target_role in (UserRole.SUPERADMIN.value, UserRole.ORGANIZATION_ADMIN.value):
        return False

    if actor.role == UserRole.ORGANIZATION_ADMIN.value:
        return target_role in (UserRole.EMPLOYEE.value, UserRole.SUB_ADMIN.value)

    if actor.role == UserRole.SUB_ADMIN.value:
        actor_perms = get_effective_permissions(db, actor)
        if target_role == UserRole.EMPLOYEE.value:
            return "employee.create" in actor_perms
        if target_role == UserRole.SUB_ADMIN.value:
            return "subadmin.create" in actor_perms

    return False


def validate_permission_delegation(
    db: Session,
    actor: User,
    requested_permission_names: list[str],
    *,
    target_user: User | None = None,
) -> list[Permission]:
    """Validate permission assignment rules and prevent privilege escalation.

    Returns resolved Permission ORM records in canonical order.
    """
    if actor.organization_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization context is required to delegate permissions.",
        )

    if actor.role not in (
        UserRole.ORGANIZATION_ADMIN.value,
        UserRole.SUB_ADMIN.value,
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Organization Admins or authorized Sub Admins can assign permissions.",
        )

    if target_user is not None:
        if target_user.organization_id != actor.organization_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found.",
            )
        if target_user.id == actor.id and actor.role == UserRole.SUB_ADMIN.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Sub Admins cannot modify their own permissions.",
            )
        if target_user.role != UserRole.SUB_ADMIN.value:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Granular permissions can only be assigned to Sub Admins.",
            )

    unique_names = sorted({name.strip() for name in requested_permission_names if name.strip()})
    if not unique_names:
        return []

    unknown = [name for name in unique_names if name not in ALL_PERMISSION_NAMES]
    if unknown:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unknown permissions requested: {', '.join(unknown)}",
        )

    if actor.role == UserRole.SUB_ADMIN.value:
        actor_perms = get_effective_permissions(db, actor)
        required_capability = (
            "subadmin.update" if target_user is not None else "subadmin.create"
        )
        if required_capability not in actor_perms:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Missing authority to manage Sub Admin permissions.",
            )

        disallowed = sorted(set(unique_names) - actor_perms)
        if disallowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=(
                    "Cannot delegate permissions you do not possess: "
                    + ", ".join(disallowed)
                ),
            )

    permissions = list(
        db.scalars(
            select(Permission)
            .where(Permission.permission_name.in_(unique_names))
            .order_by(Permission.permission_group.asc(), Permission.permission_name.asc())
        ).all()
    )
    if len(permissions) != len(unique_names):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Permission catalog is not initialized in the database.",
        )

    return permissions
