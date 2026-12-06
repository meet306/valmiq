"""Pydantic schemas for authentication and session responses."""

from datetime import datetime
import uuid

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

from app.utils.validators import normalize_email


class OrganizationLoginOption(BaseModel):
    """Minimal active organization metadata for the login organization selector."""

    id: uuid.UUID
    name: str
    organization_code: str


class OrganizationLoginRequest(BaseModel):
    """Credentials payload for unified login (auto-detects Superadmin or organization)."""

    organization_id: uuid.UUID | None = None
    organization_code: str | None = Field(default=None, min_length=2, max_length=64)
    identifier: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)
    remember_me: bool = False


class SuperadminLoginRequest(BaseModel):
    """Credentials payload for dedicated platform Superadmin login."""

    identifier: str = Field(..., min_length=1, max_length=255)
    password: str = Field(..., min_length=1, max_length=128)
    remember_me: bool = False


class AuthOrganizationSummary(BaseModel):
    """Authenticated user's organization context."""

    id: uuid.UUID
    name: str
    organization_code: str
    status: str


class AuthenticatedUserResponse(BaseModel):
    """Authenticated user session payload returned by login and /me endpoints."""

    id: uuid.UUID
    full_name: str
    email: str
    employee_id: str | None
    role: str
    status: str
    organization_id: uuid.UUID | None
    organization: AuthOrganizationSummary | None = None
    permissions: list[str] = []
    csrf_token: str


class MessageResponse(BaseModel):
    """Standard status message response."""

    message: str


class InvitationVerifyResponse(BaseModel):
    """Details returned when verifying an invitation link before password setup."""

    valid: bool
    full_name: str
    email: str
    organization_name: str
    role: str


class AcceptInvitationRequest(BaseModel):
    """Payload to activate an invited account and set its initial password."""

    token: str = Field(..., min_length=10, max_length=512)
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)

    @model_validator(mode="after")
    def validate_passwords_match(self) -> "AcceptInvitationRequest":
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class ForgotPasswordRequest(BaseModel):
    """Payload to request a password reset email."""

    email: EmailStr
    organization_id: uuid.UUID | None = None
    organization_code: str | None = Field(default=None, min_length=2, max_length=64)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: EmailStr) -> str:
        return normalize_email(str(value))


class ResetPasswordVerifyResponse(BaseModel):
    """Details returned when verifying a password reset token."""

    valid: bool
    email: str
    organization_name: str


class ResetPasswordRequest(BaseModel):
    """Payload to complete a password reset using a valid reset token."""

    token: str = Field(..., min_length=10, max_length=512)
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)

    @model_validator(mode="after")
    def validate_passwords_match(self) -> "ResetPasswordRequest":
        if self.new_password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class ChangePasswordRequest(BaseModel):
    """Payload for an authenticated user to change their password."""

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)

    @model_validator(mode="after")
    def validate_passwords_match(self) -> "ChangePasswordRequest":
        if self.new_password != self.confirm_password:
            raise ValueError("New passwords do not match.")
        return self


class ResendInvitationResponse(BaseModel):
    """Result after resending an invitation email."""

    invitation_id: uuid.UUID
    delivery_status: str
    expires_at: datetime
    message: str
