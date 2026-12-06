"""Idempotent Superadmin initialization and controlled credential rotation."""

from datetime import datetime, timezone

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import hash_password, validate_password_strength
from app.core.tenant import enable_rls_auth_bypass
from app.models import AuditLog, Role, User, UserRole, UserSession, UserStatus


def initialize_superadmin(
    db: Session,
    settings: Settings,
    *,
    rotate_credentials: bool = False,
) -> tuple[User, str]:
    """Bootstrap the platform Superadmin idempotently or rotate credentials explicitly.

    Returns a tuple of (User, action_taken) where action_taken is one of:
    'created', 'unchanged', or 'rotated'.
    """
    username = settings.SUPERADMIN_USERNAME.strip()
    email = settings.SUPERADMIN_EMAIL.strip().lower()
    password = settings.SUPERADMIN_PASSWORD

    enable_rls_auth_bypass(db)

    if not username or not email or not password:
        raise RuntimeError(
            "SUPERADMIN_USERNAME, SUPERADMIN_EMAIL, and SUPERADMIN_PASSWORD must be set."
        )

    role = db.scalar(select(Role).where(Role.name == UserRole.SUPERADMIN.value))
    if role is None:
        raise RuntimeError(
            "System role SUPERADMIN is missing. Run Alembic migrations before bootstrapping."
        )

    existing = db.scalar(
        select(User).where(
            User.role == UserRole.SUPERADMIN.value,
            User.organization_id.is_(None),
        )
    )

    if existing is None:
        validate_password_strength(password)
        superadmin = User(
            organization_id=None,
            full_name="Platform Superadmin",
            email=email,
            employee_id=username,
            password_hash=hash_password(password),
            role=UserRole.SUPERADMIN.value,
            status=UserStatus.ACTIVE.value,
            is_verified=True,
        )
        db.add(superadmin)
        db.flush()

        db.add(
            AuditLog(
                organization_id=None,
                actor_user_id=superadmin.id,
                action="SUPERADMIN_INITIALIZED",
                target_type="USER",
                target_id=str(superadmin.id),
                description="Initial platform Superadmin account bootstrapped.",
            )
        )
        db.commit()
        db.refresh(superadmin)
        return superadmin, "created"

    if not rotate_credentials:
        # Never overwrite an existing Superadmin password during normal runs.
        return existing, "unchanged"

    validate_password_strength(password)
    existing.employee_id = username
    existing.email = email
    existing.password_hash = hash_password(password)
    existing.status = UserStatus.ACTIVE.value
    existing.is_verified = True

    now = datetime.now(timezone.utc)
    db.execute(
        update(UserSession)
        .where(
            UserSession.user_id == existing.id,
            UserSession.revoked_at.is_(None),
        )
        .values(revoked_at=now)
    )

    db.add(
        AuditLog(
            organization_id=None,
            actor_user_id=existing.id,
            action="SUPERADMIN_CREDENTIALS_ROTATED",
            target_type="USER",
            target_id=str(existing.id),
            description="Platform Superadmin credentials rotated via controlled CLI.",
        )
    )
    db.commit()
    db.refresh(existing)
    return existing, "rotated"
