"""Pydantic schemas for organizations, departments, and Superadmin views."""

from datetime import datetime
import uuid

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.models import OrganizationStatus
from app.utils.validators import (
    normalize_email,
    normalize_organization_code,
    require_non_empty,
)


class OrganizationCreateRequest(BaseModel):
    """Superadmin payload to create an organization and its first Organization Admin."""

    name: str = Field(..., min_length=2, max_length=255)
    organization_code: str = Field(..., min_length=2, max_length=32)
    official_email: EmailStr
    contact_number: str | None = Field(default=None, max_length=50)
    address: str | None = Field(default=None, max_length=1000)
    status: OrganizationStatus = OrganizationStatus.ACTIVE

    admin_full_name: str = Field(..., min_length=2, max_length=255)
    admin_email: EmailStr
    admin_employee_id: str = Field(..., min_length=1, max_length=100)

    @field_validator("name", "admin_full_name", "admin_employee_id")
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        return require_non_empty(value, "Field")

    @field_validator("organization_code")
    @classmethod
    def validate_org_code(cls, value: str) -> str:
        return normalize_organization_code(value)

    @field_validator("official_email", "admin_email")
    @classmethod
    def clean_email(cls, value: EmailStr) -> str:
        return normalize_email(str(value))


class OrganizationUpdateRequest(BaseModel):
    """Superadmin payload to update organization metadata."""

    name: str | None = Field(default=None, min_length=2, max_length=255)
    official_email: EmailStr | None = None
    contact_number: str | None = Field(default=None, max_length=50)
    address: str | None = Field(default=None, max_length=1000)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return require_non_empty(value, "Organization name") if value is not None else None

    @field_validator("official_email")
    @classmethod
    def clean_email(cls, value: EmailStr | None) -> str | None:
        return normalize_email(str(value)) if value is not None else None


class OrganizationSettingsUpdateRequest(BaseModel):
    """Permitted organization settings editable by Organization Admin / authorized Sub Admin."""

    name: str | None = Field(default=None, min_length=2, max_length=255)
    official_email: EmailStr | None = None
    contact_number: str | None = Field(default=None, max_length=50)
    address: str | None = Field(default=None, max_length=1000)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return require_non_empty(value, "Organization name") if value is not None else None

    @field_validator("official_email")
    @classmethod
    def clean_email(cls, value: EmailStr | None) -> str | None:
        return normalize_email(str(value)) if value is not None else None


class OrganizationStatusUpdateRequest(BaseModel):
    """Superadmin payload to activate, deactivate, or suspend an organization."""

    status: OrganizationStatus


class OrganizationAdminSummary(BaseModel):
    """Summary of an organization's Organization Admin and latest invitation state."""

    id: uuid.UUID
    full_name: str
    email: str
    employee_id: str | None
    status: str
    is_verified: bool
    latest_invitation_id: uuid.UUID | None = None
    invitation_delivery_status: str | None = None
    invitation_expires_at: datetime | None = None


class OrganizationResponse(BaseModel):
    """Standard organization representation."""

    id: uuid.UUID
    name: str
    organization_code: str
    official_email: str
    contact_number: str | None
    address: str | None
    status: str
    created_at: datetime
    updated_at: datetime


class OrganizationDetailResponse(OrganizationResponse):
    """Detailed organization view with statistics and primary admin info."""

    total_users: int
    active_users: int
    pending_users: int
    subadmin_count: int
    department_count: int
    admins: list[OrganizationAdminSummary]


class OrganizationCreateResponse(BaseModel):
    """Response after creating an organization and its first Organization Admin."""

    organization: OrganizationResponse
    admin: OrganizationAdminSummary
    invitation_id: uuid.UUID
    invitation_delivery_status: str
    invitation_expires_at: datetime


class PaginatedOrganizationsResponse(BaseModel):
    """Paginated organization listing."""

    items: list[OrganizationResponse]
    total: int
    page: int
    page_size: int


class SuperadminActivityItem(BaseModel):
    """Platform-wide recent activity record."""

    id: uuid.UUID
    organization_id: uuid.UUID | None
    action: str
    target_type: str
    target_id: str | None
    description: str
    timestamp: datetime


class SuperadminDashboardResponse(BaseModel):
    """Real-time platform metrics for the Superadmin dashboard."""

    total_organizations: int
    active_organizations: int
    inactive_organizations: int
    suspended_organizations: int
    total_users: int
    active_users: int
    pending_users: int
    recent_activity: list[SuperadminActivityItem]


class SuperadminPlatformResetRequest(BaseModel):
    """Multi-factor confirmation payload to wipe all tenant, user, and course data."""

    confirm_phrase: str = Field(..., min_length=5, max_length=100)
    current_password: str = Field(..., min_length=1, max_length=128)
    acknowledge_irreversible: bool = False


class SuperadminPlatformResetResponse(BaseModel):
    """Summary of records permanently removed by a Superadmin platform wipe."""

    organizations_deleted: int
    users_deleted: int
    assessments_deleted: int
    modules_deleted: int
    message: str


class DepartmentCreateRequest(BaseModel):
    """Payload to create a department in the authenticated organization."""

    name: str = Field(..., min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=500)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return require_non_empty(value, "Department name")


class DepartmentUpdateRequest(BaseModel):
    """Payload to update a department in the authenticated organization."""

    name: str | None = Field(default=None, min_length=2, max_length=150)
    description: str | None = Field(default=None, max_length=500)
    is_active: bool | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        return require_non_empty(value, "Department name") if value is not None else None


class DepartmentResponse(BaseModel):
    """Department representation."""

    id: uuid.UUID
    organization_id: uuid.UUID
    name: str
    description: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
