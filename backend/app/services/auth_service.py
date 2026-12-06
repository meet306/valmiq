"""Authentication, session management, and tenant login services."""

from datetime import datetime, timedelta, timezone
import uuid

from fastapi import HTTPException, Response, status
from sqlalchemy import or_, select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.tenant import enable_rls_auth_bypass
from app.core.security import (
    dummy_password_verify,
    generate_secure_token,
    hash_password,
    hash_token,
    password_needs_rehash,
    validate_password_strength,
    verify_password,
)
from app.models import (
    AuditLog,
    Organization,
    OrganizationStatus,
    PasswordResetToken,
    User,
    UserRole,
    UserSession,
    UserStatus,
)
from app.permissions.rbac import get_effective_permissions
from app.services.email_service import (
    send_password_changed_email,
    send_password_reset_email,
)

SESSION_COOKIE_NAME = "velmiq_session"
CSRF_COOKIE_NAME = "velmiq_csrf"


def as_utc(dt: datetime) -> datetime:
    """Normalize naive datetimes (e.g. from SQLite tests) to UTC."""
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def set_auth_cookies(
    response: Response,
    settings: Settings,
    raw_session_token: str,
    raw_csrf_token: str,
    remember_me: bool,
) -> None:
    """Attach HTTP-only session cookie and CSRF cookie to the HTTP response."""
    max_age = (
        int(timedelta(days=settings.REMEMBER_ME_EXPIRE_DAYS).total_seconds())
        if remember_me
        else None
    )

    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=raw_session_token,
        httponly=True,
        secure=settings.is_production,
        samesite="lax",
        path="/",
        max_age=max_age,
    )
    response.set_cookie(
        key=CSRF_COOKIE_NAME,
        value=raw_csrf_token,
        httponly=False,
        secure=settings.is_production,
        samesite="lax",
        path="/",
        max_age=max_age,
    )


def clear_auth_cookies(response: Response, settings: Settings) -> None:
    """Expire session and CSRF cookies on the client."""
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        secure=settings.is_production,
        samesite="lax",
    )
    response.delete_cookie(
        key=CSRF_COOKIE_NAME,
        path="/",
        secure=settings.is_production,
        samesite="lax",
    )


def revoke_session_by_raw_token(
    db: Session, settings: Settings, raw_session_token: str | None
) -> None:
    """Revoke an existing server-side session if the raw token matches one."""
    if not raw_session_token:
        return
    token_hash = hash_token(raw_session_token, settings.APP_SECRET_KEY)
    now = datetime.now(timezone.utc)
    db.execute(
        update(UserSession)
        .where(
            UserSession.session_token_hash == token_hash,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )


def revoke_all_user_sessions(db: Session, user_id: uuid.UUID) -> None:
    """Revoke every active session belonging to a user."""
    now = datetime.now(timezone.utc)
    db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == user_id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )


def create_user_session(
    db: Session,
    settings: Settings,
    user: User,
    *,
    remember_me: bool = False,
    ip_address: str | None = None,
    user_agent: str | None = None,
    previous_raw_session_token: str | None = None,
) -> tuple[UserSession, str, str]:
    """Create a fresh rotated server-side session and return (session, raw_session, raw_csrf)."""
    # Prevent session fixation by invalidating any prior cookie session.
    revoke_session_by_raw_token(db, settings, previous_raw_session_token)

    raw_session_token = generate_secure_token(32)
    raw_csrf_token = generate_secure_token(32)

    now = datetime.now(timezone.utc)
    ttl = (
        timedelta(days=settings.REMEMBER_ME_EXPIRE_DAYS)
        if remember_me
        else timedelta(hours=settings.SESSION_EXPIRE_HOURS)
    )

    session = UserSession(
        session_token_hash=hash_token(raw_session_token, settings.APP_SECRET_KEY),
        csrf_token_hash=hash_token(raw_csrf_token, settings.APP_SECRET_KEY),
        user_id=user.id,
        organization_id=user.organization_id,
        ip_address=ip_address,
        user_agent=user_agent[:512] if user_agent else None,
        remember_me=remember_me,
        expires_at=now + ttl,
        created_at=now,
        last_seen_at=now,
    )
    db.add(session)
    return session, raw_session_token, raw_csrf_token


def get_user_permission_names(db: Session, user: User) -> list[str]:
    """Return sorted effective granular permission names for a user."""
    return sorted(get_effective_permissions(db, user))


def list_active_organizations_for_login(db: Session) -> list[Organization]:
    """Return active organizations (minimal public fields) for the login selector."""
    enable_rls_auth_bypass(db)
    stmt = (
        select(Organization)
        .where(Organization.status == OrganizationStatus.ACTIVE.value)
        .order_by(Organization.name.asc())
    )
    return list(db.scalars(stmt).all())


def _resolve_organization_for_login(
    db: Session,
    organization_id: uuid.UUID | None,
    organization_code: str | None,
) -> Organization | None:
    if organization_id is not None:
        return db.scalar(select(Organization).where(Organization.id == organization_id))
    if organization_code:
        normalized_code = organization_code.strip().upper()
        return db.scalar(
            select(Organization).where(Organization.organization_code == normalized_code)
        )
    return None


def _finalize_user_authentication(
    db: Session,
    settings: Settings,
    *,
    user: User | None,
    org: Organization | None,
    password: str,
    password_verified: bool = False,
    remember_me: bool,
    ip_address: str | None,
    user_agent: str | None,
    previous_raw_session_token: str | None,
) -> tuple[User, Organization | None, str, str]:
    """Verify credentials, enforce lifecycle checks, rotate session, and audit login."""
    if user is None or not user.password_hash:
        dummy_password_verify()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials.",
        )

    is_superadmin = user.role == UserRole.SUPERADMIN.value

    if not password_verified and not verify_password(password, user.password_hash):
        db.add(
            AuditLog(
                organization_id=None if is_superadmin else user.organization_id,
                actor_user_id=user.id,
                action="SUPERADMIN_LOGIN_FAILED" if is_superadmin else "LOGIN_FAILED",
                target_type="USER",
                target_id=str(user.id),
                description=(
                    "Failed Superadmin login attempt."
                    if is_superadmin
                    else "Failed login attempt with invalid password."
                ),
                metadata_json={"ip_address": ip_address},
            )
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials.",
        )

    if not is_superadmin:
        if org is None and user.organization_id is not None:
            org = db.scalar(
                select(Organization).where(Organization.id == user.organization_id)
            )
        if org is None or org.status != OrganizationStatus.ACTIVE.value:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Organization is inactive or suspended.",
            )

    if user.status != UserStatus.ACTIVE.value or not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Superadmin account is not active."
                if is_superadmin
                else "Account is not active. Please contact your administrator."
            ),
        )

    if password_needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)

    _, raw_session_token, raw_csrf_token = create_user_session(
        db,
        settings,
        user,
        remember_me=remember_me,
        ip_address=ip_address,
        user_agent=user_agent,
        previous_raw_session_token=previous_raw_session_token,
    )

    db.add(
        AuditLog(
            organization_id=None if is_superadmin else user.organization_id,
            actor_user_id=user.id,
            action="SUPERADMIN_LOGIN_SUCCESS" if is_superadmin else "LOGIN_SUCCESS",
            target_type="USER",
            target_id=str(user.id),
            description=(
                "Platform Superadmin logged in."
                if is_superadmin
                else f"User {user.email} logged in."
            ),
            metadata_json=(
                {"ip_address": ip_address}
                if is_superadmin
                else {"role": user.role, "ip_address": ip_address}
            ),
        )
    )
    db.commit()
    db.refresh(user)
    return user, (None if is_superadmin else org), raw_session_token, raw_csrf_token


def authenticate_organization_user(
    db: Session,
    settings: Settings,
    *,
    organization_id: uuid.UUID | None,
    organization_code: str | None,
    identifier: str,
    password: str,
    remember_me: bool,
    ip_address: str | None,
    user_agent: str | None,
    previous_raw_session_token: str | None,
) -> tuple[User, Organization | None, str, str]:
    """Authenticate a user with explicit org or auto-detected Superadmin/organization."""
    enable_rls_auth_bypass(db)
    cleaned_identifier = identifier.strip()
    lowered_identifier = cleaned_identifier.lower()
    has_org_hint = organization_id is not None or bool(
        organization_code and organization_code.strip()
    )

    if has_org_hint:
        org = _resolve_organization_for_login(db, organization_id, organization_code)
        if org is None:
            dummy_password_verify()
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid credentials.",
            )
        user = db.scalar(
            select(User).where(
                User.organization_id == org.id,
                User.role != UserRole.SUPERADMIN.value,
                or_(
                    User.email == lowered_identifier,
                    User.employee_id == cleaned_identifier,
                ),
            )
        )
        return _finalize_user_authentication(
            db,
            settings,
            user=user,
            org=org,
            password=password,
            remember_me=remember_me,
            ip_address=ip_address,
            user_agent=user_agent,
            previous_raw_session_token=previous_raw_session_token,
        )

    candidates = list(
        db.scalars(
            select(User).where(
                or_(
                    User.email == lowered_identifier,
                    User.employee_id == cleaned_identifier,
                )
            )
        ).all()
    )

    if not candidates:
        dummy_password_verify()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials.",
        )

    if len(candidates) == 1:
        return _finalize_user_authentication(
            db,
            settings,
            user=candidates[0],
            org=None,
            password=password,
            remember_me=remember_me,
            ip_address=ip_address,
            user_agent=user_agent,
            previous_raw_session_token=previous_raw_session_token,
        )

    # Disambiguate when the same email/employee_id exists in multiple tenants.
    verified_matches = [
        candidate
        for candidate in candidates
        if candidate.password_hash and verify_password(password, candidate.password_hash)
    ]
    if not verified_matches:
        dummy_password_verify()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials.",
        )
    if len(verified_matches) > 1:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "Multiple accounts match these credentials. "
                "Please sign in using your organization-specific email."
            ),
        )

    return _finalize_user_authentication(
        db,
        settings,
        user=verified_matches[0],
        org=None,
        password=password,
        password_verified=True,
        remember_me=remember_me,
        ip_address=ip_address,
        user_agent=user_agent,
        previous_raw_session_token=previous_raw_session_token,
    )


def authenticate_superadmin(
    db: Session,
    settings: Settings,
    *,
    identifier: str,
    password: str,
    remember_me: bool,
    ip_address: str | None,
    user_agent: str | None,
    previous_raw_session_token: str | None,
) -> tuple[User, str, str]:
    """Authenticate the platform Superadmin via dedicated platform login."""
    enable_rls_auth_bypass(db)
    cleaned_identifier = identifier.strip()
    lowered_identifier = cleaned_identifier.lower()

    user = db.scalar(
        select(User).where(
            User.role == UserRole.SUPERADMIN.value,
            User.organization_id.is_(None),
            or_(
                User.email == lowered_identifier,
                User.employee_id == cleaned_identifier,
            ),
        )
    )
    authenticated_user, _, raw_session_token, raw_csrf_token = (
        _finalize_user_authentication(
            db,
            settings,
            user=user,
            org=None,
            password=password,
            remember_me=remember_me,
            ip_address=ip_address,
            user_agent=user_agent,
            previous_raw_session_token=previous_raw_session_token,
        )
    )
    return authenticated_user, raw_session_token, raw_csrf_token


def logout_session(
    db: Session,
    session: UserSession,
    user: User,
) -> None:
    """Invalidate the active session and record an audit event."""
    session.revoked_at = datetime.now(timezone.utc)
    db.add(
        AuditLog(
            organization_id=user.organization_id,
            actor_user_id=user.id,
            action="LOGOUT",
            target_type="USER",
            target_id=str(user.id),
            description=f"User {user.email} logged out.",
        )
    )
    db.commit()


def request_password_reset(
    db: Session,
    settings: Settings,
    *,
    email: str,
    organization_id: uuid.UUID | None = None,
    organization_code: str | None = None,
) -> None:
    """Generate a hashed password reset token and email it without leaking account existence."""
    enable_rls_auth_bypass(db)
    cleaned_email = email.strip().lower()
    org_filter_id: uuid.UUID | None = None

    if organization_id is not None or organization_code:
        org = _resolve_organization_for_login(db, organization_id, organization_code)
        if org is None or org.status != OrganizationStatus.ACTIVE.value:
            return
        org_filter_id = org.id

    stmt = select(User).where(
        User.email == cleaned_email,
        User.role != UserRole.SUPERADMIN.value,
        User.status == UserStatus.ACTIVE.value,
        User.is_verified.is_(True),
    )
    if org_filter_id is not None:
        stmt = stmt.where(User.organization_id == org_filter_id)

    matching_users = list(db.scalars(stmt).all())
    if not matching_users:
        return

    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.PASSWORD_RESET_EXPIRE_MINUTES)

    for user in matching_users:
        org = db.scalar(
            select(Organization).where(
                Organization.id == user.organization_id,
                Organization.status == OrganizationStatus.ACTIVE.value,
            )
        )
        if org is None:
            continue

        db.execute(
            update(PasswordResetToken)
            .where(
                PasswordResetToken.user_id == user.id,
                PasswordResetToken.used_at.is_(None),
                PasswordResetToken.revoked.is_(False),
            )
            .values(revoked=True)
        )

        raw_token = generate_secure_token(32)
        db.add(
            PasswordResetToken(
                organization_id=user.organization_id,
                user_id=user.id,
                token_hash=hash_token(raw_token, settings.APP_SECRET_KEY),
                expires_at=expires_at,
            )
        )
        db.add(
            AuditLog(
                organization_id=org.id,
                actor_user_id=user.id,
                action="PASSWORD_RESET_REQUESTED",
                target_type="USER",
                target_id=str(user.id),
                description=f"Password reset requested for {user.email}.",
            )
        )
        db.commit()

        try:
            send_password_reset_email(
                settings,
                to_email=user.email,
                recipient_name=user.full_name,
                organization_name=org.name,
                raw_token=raw_token,
            )
        except Exception:
            # Never leak account existence or fail forgot-password silently on SMTP error.
            db.add(
                AuditLog(
                    organization_id=org.id,
                    actor_user_id=user.id,
                    action="PASSWORD_RESET_EMAIL_FAILED",
                    target_type="USER",
                    target_id=str(user.id),
                    description=f"Failed to send password reset email to {user.email}.",
                )
            )
            db.commit()


def verify_password_reset_token(
    db: Session, settings: Settings, raw_token: str
) -> tuple[PasswordResetToken, User, Organization]:
    """Validate a password reset token and verify the user and organization are active."""
    enable_rls_auth_bypass(db)
    cleaned = raw_token.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token is required.",
        )

    token_hash = hash_token(cleaned, settings.APP_SECRET_KEY)
    reset_record = db.scalar(
        select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
    )
    if (
        reset_record is None
        or reset_record.used_at is not None
        or reset_record.revoked
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset link is invalid or has already been used.",
        )

    now = datetime.now(timezone.utc)
    if as_utc(reset_record.expires_at) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset link has expired.",
        )

    user = db.scalar(select(User).where(User.id == reset_record.user_id))
    if (
        user is None
        or user.status != UserStatus.ACTIVE.value
        or not user.is_verified
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is not active.",
        )

    org = db.scalar(
        select(Organization).where(Organization.id == user.organization_id)
    )
    if org is None or org.status != OrganizationStatus.ACTIVE.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization is inactive or suspended.",
        )

    return reset_record, user, org


def complete_password_reset(
    db: Session,
    settings: Settings,
    *,
    raw_token: str,
    new_password: str,
) -> User:
    """Complete password reset, invalidate token & all sessions, and email confirmation."""
    reset_record, user, org = verify_password_reset_token(db, settings, raw_token)

    try:
        validate_password_strength(new_password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    now = datetime.now(timezone.utc)
    user.password_hash = hash_password(new_password)
    reset_record.used_at = now
    reset_record.revoked = True

    revoke_all_user_sessions(db, user.id)

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=user.id,
            action="PASSWORD_RESET_COMPLETED",
            target_type="USER",
            target_id=str(user.id),
            description=f"Password reset completed for {user.email}.",
        )
    )
    db.commit()
    db.refresh(user)

    try:
        send_password_changed_email(
            settings,
            to_email=user.email,
            recipient_name=user.full_name,
            organization_name=org.name,
        )
    except Exception:
        pass

    return user


def change_user_password(
    db: Session,
    settings: Settings,
    *,
    current_user: User,
    current_session: UserSession,
    current_password: str,
    new_password: str,
) -> None:
    """Change the authenticated user's password and invalidate other active sessions."""
    if not current_user.password_hash or not verify_password(
        current_password, current_user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if current_password == new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from your current password.",
        )

    try:
        validate_password_strength(new_password)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    current_user.password_hash = hash_password(new_password)

    now = datetime.now(timezone.utc)
    db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == current_user.id,
            UserSession.id != current_session.id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )

    db.add(
        AuditLog(
            organization_id=current_user.organization_id,
            actor_user_id=current_user.id,
            action="PASSWORD_CHANGED",
            target_type="USER",
            target_id=str(current_user.id),
            description=f"User {current_user.email} changed their password.",
        )
    )
    db.commit()

    org_name = "Velmiq Platform"
    if current_user.organization_id is not None:
        org = db.scalar(
            select(Organization).where(Organization.id == current_user.organization_id)
        )
        if org is not None:
            org_name = org.name

    try:
        send_password_changed_email(
            settings,
            to_email=current_user.email,
            recipient_name=current_user.full_name,
            organization_name=org_name,
        )
    except Exception:
        pass
