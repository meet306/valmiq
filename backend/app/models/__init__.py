"""Export all SQLAlchemy ORM models so Alembic discovers every table."""

from app.models.audit_log import AuditLog
from app.models.invitation import DeliveryStatus, InvitationToken, PasswordResetToken
from app.models.learning import (
    Assessment,
    AssessmentAssignment,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResponse,
    EmployeeActivity,
    EmployeeBadge,
    EmployeeGamificationProfile,
    EmployeeSkillSnapshot,
    GameAttempt,
    LearningMaterial,
    LearningRecommendation,
    ModuleAssignment,
    OrganizationCompetency,
    TrainingModule,
)
from app.models.organization import Department, Organization, OrganizationStatus
from app.models.permission import Permission, Role, UserPermission
from app.models.user import User, UserRole, UserSession, UserStatus

__all__ = [
    "Assessment",
    "AssessmentAssignment",
    "AssessmentAttempt",
    "AssessmentQuestion",
    "AssessmentResponse",
    "AuditLog",
    "DeliveryStatus",
    "Department",
    "EmployeeActivity",
    "EmployeeBadge",
    "EmployeeGamificationProfile",
    "EmployeeSkillSnapshot",
    "GameAttempt",
    "InvitationToken",
    "LearningMaterial",
    "LearningRecommendation",
    "ModuleAssignment",
    "Organization",
    "OrganizationCompetency",
    "OrganizationStatus",
    "PasswordResetToken",
    "Permission",
    "Role",
    "TrainingModule",
    "User",
    "UserPermission",
    "UserRole",
    "UserSession",
    "UserStatus",
]
