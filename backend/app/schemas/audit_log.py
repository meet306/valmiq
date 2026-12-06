"""Pydantic schemas for audit log queries and responses."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel


class AuditLogItemResponse(BaseModel):
    """Single immutable audit log entry."""

    id: uuid.UUID
    organization_id: uuid.UUID | None
    actor_user_id: uuid.UUID | None
    actor_email: str | None = None
    actor_name: str | None = None
    action: str
    target_type: str
    target_id: str | None
    description: str
    metadata: dict[str, Any] | None = None
    timestamp: datetime


class PaginatedAuditLogsResponse(BaseModel):
    """Paginated audit log listing."""

    items: list[AuditLogItemResponse]
    total: int
    page: int
    page_size: int
