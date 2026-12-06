"""Pydantic schemas for RBAC permissions catalog and assignments."""

import uuid

from pydantic import BaseModel


class PermissionItem(BaseModel):
    """Single granular permission record."""

    id: uuid.UUID
    permission_name: str
    permission_group: str
    description: str


class PermissionGroupResponse(BaseModel):
    """Permissions grouped by category for checkbox UI rendering."""

    group: str
    permissions: list[PermissionItem]


class PermissionCatalogResponse(BaseModel):
    """Complete permission catalog plus the actor's assignable subset."""

    groups: list[PermissionGroupResponse]
    assignable_permissions: list[str]


class MyPermissionsResponse(BaseModel):
    """Authenticated user's role and effective permission list."""

    role: str
    permissions: list[str]
