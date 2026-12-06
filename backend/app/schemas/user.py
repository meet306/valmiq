"""Pydantic schemas for Employees, Sub Admins, and profile updates."""

from datetime import datetime
import uuid

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models import UserStatus
from app.utils.validators import normalize_email, require_non_empty


class EmployeeCreateRequest(BaseModel):
    """Payload to create an organization Employee account."""

    full_name: str = Field(..., min_length=2, max_length=255)
    employee_id: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    department_id: uuid.UUID | None = None
    designation: str | None = Field(default=None, max_length=150)

    @field_validator("full_name", "employee_id")
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        return require_non_empty(value, "Field")

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: EmailStr) -> str:
        return normalize_email(str(value))


class SubAdminCreateRequest(BaseModel):
    """Payload to create an organization Sub Admin with delegated permissions."""

    full_name: str = Field(..., min_length=2, max_length=255)
    employee_id: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    department_id: uuid.UUID | None = None
    designation: str | None = Field(default=None, max_length=150)
    permissions: list[str] = Field(default_factory=list)

    @field_validator("full_name", "employee_id")
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        return require_non_empty(value, "Field")

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: EmailStr) -> str:
        return normalize_email(str(value))


class UserUpdateRequest(BaseModel):
    """Payload for admins to update an organization user's details."""

    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    employee_id: str | None = Field(default=None, min_length=1, max_length=100)
    email: EmailStr | None = None
    department_id: uuid.UUID | None = None
    designation: str | None = Field(default=None, max_length=150)

    @field_validator("full_name", "employee_id")
    @classmethod
    def validate_optional_text(cls, value: str | None) -> str | None:
        return require_non_empty(value, "Field") if value is not None else None

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: EmailStr | None) -> str | None:
        return normalize_email(str(value)) if value is not None else None


class UserStatusUpdateRequest(BaseModel):
    """Payload to activate or deactivate an organization user."""

    status: UserStatus


class SubAdminPermissionsUpdateRequest(BaseModel):
    """Payload to replace a Sub Admin's delegated granular permissions."""

    permissions: list[str]


class SelfProfileUpdateRequest(BaseModel):
    """Permitted profile fields an authenticated user can update on their own account."""

    full_name: str | None = Field(default=None, min_length=2, max_length=255)
    designation: str | None = Field(default=None, max_length=150)

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return require_non_empty(value, "Full name") if value is not None else None


class UserResponse(BaseModel):
    """User account representation within an organization."""

    id: uuid.UUID
    organization_id: uuid.UUID | None
    full_name: str
    email: str
    employee_id: str | None
    role: str
    department_id: uuid.UUID | None
    department_name: str | None = None
    designation: str | None
    status: str
    is_verified: bool
    permissions: list[str] = []
    latest_invitation_id: uuid.UUID | None = None
    invitation_delivery_status: str | None = None
    created_at: datetime
    updated_at: datetime


class PaginatedUsersResponse(BaseModel):
    """Paginated organization users response."""

    items: list[UserResponse]
    total: int
    page: int
    page_size: int


class OrganizationDashboardResponse(BaseModel):
    """Real-time statistics for an organization's admin/subadmin dashboard."""

    organization_id: uuid.UUID
    organization_name: str
    organization_code: str
    total_employees: int
    active_employees: int
    pending_employees: int
    deactivated_employees: int
    total_subadmins: int
    total_departments: int
