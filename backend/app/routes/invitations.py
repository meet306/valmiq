"""Invitation management routes (resend expired or failed invitations)."""

import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.dependencies import require_role
from app.models import User, UserRole
from app.schemas.auth import ResendInvitationResponse
from app.services.invitation_service import resend_invitation

router = APIRouter(prefix="/api/invitations", tags=["Invitations"])


@router.post("/{invitation_id}/resend", response_model=ResendInvitationResponse)
def post_resend_invitation(
    invitation_id: uuid.UUID,
    current_user: User = Depends(
        require_role(
            UserRole.SUPERADMIN,
            UserRole.ORGANIZATION_ADMIN,
            UserRole.SUB_ADMIN,
        )
    ),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> ResendInvitationResponse:
    """Issue a fresh 24-hour invitation token and resend the invitation email."""
    new_invitation = resend_invitation(db, settings, current_user, invitation_id)
    return ResendInvitationResponse(
        invitation_id=new_invitation.id,
        delivery_status=new_invitation.delivery_status,
        expires_at=new_invitation.expires_at,
        message=(
            "Invitation email sent."
            if new_invitation.delivery_status == "SENT"
            else "Invitation regenerated, but SMTP email delivery failed."
        ),
    )
