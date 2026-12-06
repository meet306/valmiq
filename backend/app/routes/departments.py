"""Department CRUD routes strictly scoped to the authenticated organization."""

import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_organization, require_permission
from app.models import Department, Organization, User
from app.schemas.auth import MessageResponse
from app.schemas.organization import (
    DepartmentCreateRequest,
    DepartmentResponse,
    DepartmentUpdateRequest,
)
from app.services.organization_service import (
    create_department,
    delete_department,
    list_departments,
    update_department,
)

router = APIRouter(prefix="/api/departments", tags=["Departments"])


def _to_department_response(dept: Department) -> DepartmentResponse:
    return DepartmentResponse(
        id=dept.id,
        organization_id=dept.organization_id,
        name=dept.name,
        description=dept.description,
        is_active=dept.is_active,
        created_at=dept.created_at,
        updated_at=dept.updated_at,
    )


@router.get("", response_model=list[DepartmentResponse])
def get_departments(
    _: User = Depends(
        require_permission(
            "department.view",
            "employee.view",
            "employee.create",
            "employee.update",
            "subadmin.create",
            "subadmin.update",
            require_all=False,
        )
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> list[DepartmentResponse]:
    """List departments in the authenticated organization."""
    return [_to_department_response(d) for d in list_departments(db, org.id)]


@router.post("", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def post_department(
    payload: DepartmentCreateRequest,
    current_user: User = Depends(require_permission("department.create")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> DepartmentResponse:
    """Create a department in the authenticated organization."""
    dept = create_department(db, current_user, org.id, payload)
    return _to_department_response(dept)


@router.patch("/{department_id}", response_model=DepartmentResponse)
def patch_department(
    department_id: uuid.UUID,
    payload: DepartmentUpdateRequest,
    current_user: User = Depends(require_permission("department.update")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> DepartmentResponse:
    """Update a department in the authenticated organization."""
    dept = update_department(db, current_user, org.id, department_id, payload)
    return _to_department_response(dept)


@router.delete("/{department_id}", response_model=MessageResponse)
def remove_department(
    department_id: uuid.UUID,
    current_user: User = Depends(require_permission("department.delete")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Delete a department in the authenticated organization."""
    delete_department(db, current_user, org.id, department_id)
    return MessageResponse(message="Department deleted successfully.")
