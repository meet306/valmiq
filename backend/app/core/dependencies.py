"""Reusable FastAPI dependencies for authentication, CSRF, and tenant resolution."""

from datetime import datetime, timedelta, timezone

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.security import constant_time_equals, hash_token
from app.core.tenant import enable_rls_auth_bypass, set_rls_tenant_context
from app.models import (
    Organization,
    OrganizationStatus,
    User,
    UserRole,
    UserSession,
    UserStatus,
)
from app.permissions.rbac import user_has_permissions
from app.services.auth_service import SESSION_COOKIE_NAME, as_utc

_STATE_CHANGING_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})


def get_current_session(
    request: Request,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> UserSession:
    """Resolve and validate the server-side session from the HTTP-only cookie."""
    raw_session_token = request.cookies.get(SESSION_COOKIE_NAME)
    if not raw_session_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    session_hash = hash_token(raw_session_token, settings.APP_SECRET_KEY)
    enable_rls_auth_bypass(db)
    session = db.scalar(
        select(UserSession).where(UserSession.session_token_hash == session_hash)
    )
    if session is None or session.revoked_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session is invalid or has been revoked.",
        )

    now = datetime.now(timezone.utc)
    if as_utc(session.expires_at) <= now:
        session.revoked_at = now
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session has expired.",
        )

    # Enforce CSRF protection automatically on all authenticated mutating requests.
    if request.method.upper() in _STATE_CHANGING_METHODS:
        csrf_header = request.headers.get("X-CSRF-Token")
        if not csrf_header:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Missing CSRF token.",
            )
        provided_csrf_hash = hash_token(csrf_header, settings.APP_SECRET_KEY)
        if not constant_time_equals(provided_csrf_hash, session.csrf_token_hash):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Invalid CSRF token.",
            )

    if (now - as_utc(session.last_seen_at)) > timedelta(minutes=5):
        session.last_seen_at = now
        db.commit()

    return session


def get_current_user(
    session: UserSession = Depends(get_current_session),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the active, verified user and validate tenant consistency."""
    user = db.scalar(select(User).where(User.id == session.user_id))
    now = datetime.now(timezone.utc)

    if (
        user is None
        or user.status != UserStatus.ACTIVE.value
        or not user.is_verified
        or user.organization_id != session.organization_id
    ):
        session.revoked_at = now
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is inactive or unverified.",
        )

    if user.organization_id is not None:
        org = db.scalar(
            select(Organization).where(Organization.id == user.organization_id)
        )
        if org is None or org.status != OrganizationStatus.ACTIVE.value:
            session.revoked_at = now
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Organization is inactive or suspended.",
            )

    set_rls_tenant_context(
        db,
        organization_id=user.organization_id,
        is_superadmin=(user.role == UserRole.SUPERADMIN.value),
    )
    return user


def get_current_organization(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Organization:
    """Resolve the authenticated user's active organization strictly from session."""
    if current_user.organization_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization context is required for this endpoint.",
        )

    org = db.scalar(
        select(Organization).where(
            Organization.id == current_user.organization_id,
            Organization.status == OrganizationStatus.ACTIVE.value,
        )
    )
    if org is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization is inactive or suspended.",
        )

    return org


def require_role(*allowed_roles: UserRole | str):
    """FastAPI dependency restricting access to users holding one of allowed_roles."""
    allowed_values = frozenset(
        role.value if isinstance(role, UserRole) else str(role)
        for role in allowed_roles
    )

    def _role_dependency(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in allowed_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action.",
            )
        return current_user

    return _role_dependency


def require_permission(*required_permissions: str, require_all: bool = True):
    """FastAPI dependency restricting access by organization role and granular permissions."""

    def _permission_dependency(
        current_user: User = Depends(get_current_user),
        db: Session = Depends(get_db),
    ) -> User:
        if not user_has_permissions(
            db, current_user, required_permissions, require_all=require_all
        ):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this operation.",
            )
        return current_user

    return _permission_dependency
