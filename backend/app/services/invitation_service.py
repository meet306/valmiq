"""Invitation token issuance, SMTP dispatch, verification, acceptance, and resend."""

from datetime import datetime, timedelta, timezone
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.tenant import enable_rls_auth_bypass, set_rls_tenant_context
from app.core.security import (
    generate_secure_token,
    hash_password,
    hash_token,
    validate_password_strength,
)
from app.models import (
    AuditLog,
    DeliveryStatus,
    InvitationToken,
    Organization,
    OrganizationStatus,
    User,
    UserRole,
    UserStatus,
)
from app.permissions.rbac import get_effective_permissions
from app.services.auth_service import as_utc
from app.services.email_service import send_invitation_email


def issue_invitation_token(
    db: Session,
    settings: Settings,
    user: User,
    *,
    created_by: uuid.UUID | None,
) -> tuple[InvitationToken, str]:
    """Revoke prior unused invitations for user and create a fresh 24-hour hashed token.

    Caller owns the enclosing transaction commit.
    """
    db.execute(
        update(InvitationToken)
        .where(
            InvitationToken.user_id == user.id,
            InvitationToken.used_at.is_(None),
            InvitationToken.revoked.is_(False),
        )
        .values(revoked=True)
    )

    raw_token = generate_secure_token(32)
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(hours=settings.INVITATION_EXPIRE_HOURS)

    token_record = InvitationToken(
        organization_id=user.organization_id,
        user_id=user.id,
        token_hash=hash_token(raw_token, settings.APP_SECRET_KEY),
        expires_at=expires_at,
        delivery_status=DeliveryStatus.PENDING.value,
        created_by=created_by,
    )
    db.add(token_record)
    db.flush()
    return token_record, raw_token


def get_latest_invitation_for_user(
    db: Session, user_id: uuid.UUID
) -> InvitationToken | None:
    """Return the most recently created invitation token for a user, if any."""
    return db.scalar(
        select(InvitationToken)
        .where(InvitationToken.user_id == user_id)
        .order_by(InvitationToken.created_at.desc())
        .limit(1)
    )


def dispatch_invitation_email(
    db: Session,
    settings: Settings,
    *,
    user: User,
    organization_name: str,
    invitation: InvitationToken,
    raw_token: str,
    is_reminder: bool = False,
) -> InvitationToken:
    """Send invitation email via SMTP and record SENT or FAILED delivery status."""
    try:
        send_invitation_email(
            settings,
            to_email=user.email,
            recipient_name=user.full_name,
            organization_name=organization_name,
            role=user.role,
            raw_token=raw_token,
            is_reminder=is_reminder,
        )
        invitation.delivery_status = DeliveryStatus.SENT.value
        invitation.delivery_error = None
    except Exception as exc:
        invitation.delivery_status = DeliveryStatus.FAILED.value
        invitation.delivery_error = str(exc)[:500]
        db.add(
            AuditLog(
                organization_id=user.organization_id,
                actor_user_id=None,
                action="INVITATION_EMAIL_FAILED",
                target_type="INVITATION",
                target_id=str(invitation.id),
                description=f"SMTP delivery failed for invitation to {user.email}.",
            )
        )

    db.commit()
    db.refresh(invitation)
    return invitation


def verify_invitation_token(
    db: Session, settings: Settings, raw_token: str
) -> tuple[InvitationToken, User, Organization]:
    """Validate an invitation token and ensure the user and organization are eligible."""
    enable_rls_auth_bypass(db)
    cleaned = raw_token.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invitation token is required.",
        )

    token_hash = hash_token(cleaned, settings.APP_SECRET_KEY)
    invitation = db.scalar(
        select(InvitationToken).where(InvitationToken.token_hash == token_hash)
    )
    if invitation is None or invitation.used_at is not None or invitation.revoked:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invitation link is invalid or has already been used.",
        )

    now = datetime.now(timezone.utc)
    if as_utc(invitation.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invitation link has expired. Please request a new invitation.",
        )

    user = db.scalar(select(User).where(User.id == invitation.user_id))
    if user is None or user.status != UserStatus.PENDING.value or user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This account is no longer eligible for invitation activation.",
        )

    org = db.scalar(
        select(Organization).where(Organization.id == user.organization_id)
    )
    if org is None or org.status != OrganizationStatus.ACTIVE.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization is inactive or suspended.",
        )

    return invitation, user, org


def accept_invitation(
    db: Session, settings: Settings, raw_token: str, new_password: str
) -> User:
    """Verify invitation token, set Argon2 password, and activate the account."""
    invitation, user, org = verify_invitation_token(db, settings, raw_token)

    try:
        validate_password_strength(new_password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(new_password)
    user.status = UserStatus.ACTIVE.value
    user.is_verified = True

    invitation.used_at = now
    invitation.revoked = True

    db.execute(
        update(InvitationToken)
        .where(
            InvitationToken.user_id == user.id,
            InvitationToken.id != invitation.id,
            InvitationToken.revoked.is_(False),
        )
        .values(revoked=True)
    )

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=user.id,
            action="INVITATION_ACCEPTED",
            target_type="USER",
            target_id=str(user.id),
            description=f"User {user.email} accepted invitation and activated account.",
        )
    )
    db.commit()
    db.refresh(user)

    if user.role == UserRole.EMPLOYEE.value:
        from app.services.seed_service import ensure_employee_assigned_curriculum

        set_rls_tenant_context(db, organization_id=org.id, is_superadmin=False)
        org_admin = db.scalar(
            select(User)
            .where(
                User.organization_id == org.id,
                User.role == UserRole.ORGANIZATION_ADMIN.value,
            )
            .limit(1)
        )
        seed_actor = org_admin if org_admin is not None else user
        ensure_employee_assigned_curriculum(
            db,
            org_id=org.id,
            actor=seed_actor,
            employee=user,
        )
        enable_rls_auth_bypass(db)

    return user


def _authorize_invitation_resend(db: Session, actor: User, target_user: User) -> None:
    if actor.role == UserRole.SUPERADMIN.value:
        if target_user.role != UserRole.ORGANIZATION_ADMIN.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Superadmin can only resend Organization Admin invitations.",
            )
        return

    if (
        actor.organization_id is None
        or target_user.organization_id != actor.organization_id
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    if actor.role == UserRole.ORGANIZATION_ADMIN.value:
        return

    if actor.role == UserRole.SUB_ADMIN.value:
        perms = get_effective_permissions(db, actor)
        if target_user.role == UserRole.EMPLOYEE.value and (
            "employee.create" in perms or "employee.update" in perms
        ):
            return
        if target_user.role == UserRole.SUB_ADMIN.value and (
            "subadmin.create" in perms or "subadmin.update" in perms
        ):
            return

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to resend this invitation.",
    )


def resend_invitation(
    db: Session,
    settings: Settings,
    actor: User,
    invitation_id: uuid.UUID,
) -> InvitationToken:
    """Issue a fresh 24-hour invitation token for a pending user and resend email."""
    old_inv = db.scalar(
        select(InvitationToken).where(InvitationToken.id == invitation_id)
    )
    if old_inv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    target_user = db.scalar(select(User).where(User.id == old_inv.user_id))
    if target_user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invitation not found.",
        )

    _authorize_invitation_resend(db, actor, target_user)

    if target_user.status != UserStatus.PENDING.value or target_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is already activated.",
        )

    org = db.scalar(
        select(Organization).where(Organization.id == target_user.organization_id)
    )
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Organization not found.",
        )

    new_inv, raw_token = issue_invitation_token(
        db, settings, target_user, created_by=actor.id
    )
    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=actor.id,
            action="INVITATION_RESENT",
            target_type="INVITATION",
            target_id=str(new_inv.id),
            description=f"Resent invitation to {target_user.email}.",
            metadata_json={"previous_invitation_id": str(old_inv.id)},
        )
    )
    db.commit()
    db.refresh(new_inv)

    return dispatch_invitation_email(
        db,
        settings,
        user=target_user,
        organization_name=org.name,
        invitation=new_inv,
        raw_token=raw_token,
        is_reminder=True,
    )
