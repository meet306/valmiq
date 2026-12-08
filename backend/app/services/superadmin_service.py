"""Idempotent Superadmin initialization and controlled credential rotation."""

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.security import (
    hash_password,
    validate_password_strength,
    verify_password,
)
from app.core.tenant import enable_rls_auth_bypass
from app.models import (
    Assessment,
    AssessmentAssignment,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResponse,
    AuditLog,
    Department,
    EmployeeActivity,
    EmployeeBadge,
    EmployeeGamificationProfile,
    EmployeeSkillSnapshot,
    GameAttempt,
    InvitationToken,
    LearningRecommendation,
    ModuleAssignment,
    Organization,
    PasswordResetToken,
    Role,
    TrainingModule,
    User,
    UserPermission,
    UserRole,
    UserSession,
    UserStatus,
)

PLATFORM_RESET_CONFIRM_PHRASE = "DELETE ALL PLATFORM DATA"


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


def reset_all_platform_data(
    db: Session,
    current_user: User,
    *,
    confirm_phrase: str,
    current_password: str,
    acknowledge_irreversible: bool,
) -> dict[str, int | str]:
    """Permanently wipe all organizations, admins, employees, modules, and assessments.

    Preserves only the platform Superadmin account, its active sessions, and system
    RBAC definitions. Requires explicit acknowledgment, exact confirmation phrase,
    and verified Superadmin password.
    """
    if current_user.role != UserRole.SUPERADMIN.value:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Platform Superadmin can perform a platform reset.",
        )

    if not acknowledge_irreversible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must acknowledge that this action is permanent and irreversible.",
        )

    if confirm_phrase.strip() != PLATFORM_RESET_CONFIRM_PHRASE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Confirmation phrase must exactly match '{PLATFORM_RESET_CONFIRM_PHRASE}'.",
        )

    enable_rls_auth_bypass(db)
    if not current_user.password_hash or not verify_password(
        current_password, current_user.password_hash
    ):
        db.add(
            AuditLog(
                organization_id=None,
                actor_user_id=current_user.id,
                action="PLATFORM_DATA_RESET_DENIED",
                target_type="PLATFORM",
                description="Rejected platform data wipe due to invalid Superadmin password.",
            )
        )
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid Superadmin password.",
        )

    orgs_deleted = db.scalar(select(func.count(Organization.id))) or 0
    users_deleted = (
        db.scalar(
            select(func.count(User.id)).where(User.role != UserRole.SUPERADMIN.value)
        )
        or 0
    )
    assessments_deleted = db.scalar(select(func.count(Assessment.id))) or 0
    modules_deleted = db.scalar(select(func.count(TrainingModule.id))) or 0

    non_sa_users_subq = select(User.id).where(User.role != UserRole.SUPERADMIN.value)

    # Delete child tenant records in dependency-safe order before Organizations.
    for model in (
        EmployeeActivity,
        LearningRecommendation,
        EmployeeBadge,
        EmployeeGamificationProfile,
        EmployeeSkillSnapshot,
        GameAttempt,
        ModuleAssignment,
        TrainingModule,
        AssessmentResponse,
        AssessmentAttempt,
        AssessmentAssignment,
        AssessmentQuestion,
        Assessment,
        InvitationToken,
        PasswordResetToken,
    ):
        db.execute(delete(model))

    db.execute(
        delete(UserPermission).where(UserPermission.user_id.in_(non_sa_users_subq))
    )
    db.execute(delete(UserSession).where(UserSession.organization_id.is_not(None)))
    db.execute(delete(AuditLog).where(AuditLog.organization_id.is_not(None)))
    db.execute(delete(User).where(User.role != UserRole.SUPERADMIN.value))
    db.execute(delete(Department))
    db.execute(delete(Organization))

    db.add(
        AuditLog(
            organization_id=None,
            actor_user_id=current_user.id,
            action="PLATFORM_DATA_RESET",
            target_type="PLATFORM",
            target_id="ALL",
            description=(
                f"Superadmin wiped all platform data: {orgs_deleted} organization(s), "
                f"{users_deleted} user(s), {assessments_deleted} assessment(s), "
                f"and {modules_deleted} module(s)."
            ),
        )
    )
    db.commit()

    return {
        "organizations_deleted": int(orgs_deleted),
        "users_deleted": int(users_deleted),
        "assessments_deleted": int(assessments_deleted),
        "modules_deleted": int(modules_deleted),
        "message": (
            f"Platform cleaned: deleted {orgs_deleted} organization(s), "
            f"{users_deleted} user(s), {assessments_deleted} assessment(s), "
            f"and {modules_deleted} training module(s)."
        ),
    }
