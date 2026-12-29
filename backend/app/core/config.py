"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Typed environment configuration for Velmiq."""

    model_config = SettingsConfigDict(
        env_file=str(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=True,
    )

    # Application
    ENVIRONMENT: str = "development"
    APP_NAME: str = "Velmiq"

    # Database
    DATABASE_URL: str = ""

    # Security & Sessions
    APP_SECRET_KEY: str = ""
    SESSION_EXPIRE_HOURS: int = Field(default=24, ge=1)
    REMEMBER_ME_EXPIRE_DAYS: int = Field(default=14, ge=1)
    INVITATION_EXPIRE_HOURS: int = Field(default=24, ge=1)
    PASSWORD_RESET_EXPIRE_MINUTES: int = Field(default=30, ge=5)

    # URLs
    FRONTEND_URL: str = ""
    BACKEND_URL: str = ""

    # Superadmin Bootstrap
    SUPERADMIN_USERNAME: str = ""
    SUPERADMIN_EMAIL: str = ""
    SUPERADMIN_PASSWORD: str = ""

    # SMTP & HTTPS Email Delivery
    SMTP_HOST: str = ""
    SMTP_PORT: int = Field(default=587, ge=1, le=65535)
    SMTP_USERNAME: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_FROM_EMAIL: str = ""
    SMTP_USE_TLS: bool = True
    BREVO_API_KEY: Optional[str] = None
    RESEND_API_KEY: Optional[str] = None

    # Groq LLM API (Skill-Gap Diagnosis & Learning Recommendations)
    GROQ_API_KEY: Optional[str] = None
    GROQ_MODEL: str = "llama-3.3-70b-versatile"

    @property
    def is_production(self) -> bool:
        """Return True when running in production mode."""
        return self.ENVIRONMENT.strip().lower() == "production"


def validate_startup_config(settings: Settings) -> None:
    """Validate required environment variables during application startup."""
    errors: list[str] = []

    required_fields = [
        ("DATABASE_URL", settings.DATABASE_URL),
        ("APP_SECRET_KEY", settings.APP_SECRET_KEY),
        ("FRONTEND_URL", settings.FRONTEND_URL),
        ("BACKEND_URL", settings.BACKEND_URL),
        ("SUPERADMIN_USERNAME", settings.SUPERADMIN_USERNAME),
        ("SUPERADMIN_EMAIL", settings.SUPERADMIN_EMAIL),
        ("SUPERADMIN_PASSWORD", settings.SUPERADMIN_PASSWORD),
        ("SMTP_HOST", settings.SMTP_HOST),
        ("SMTP_FROM_EMAIL", settings.SMTP_FROM_EMAIL),
    ]

    for name, value in required_fields:
        if not value or not str(value).strip():
            errors.append(f"{name} is required and cannot be empty.")

    if settings.DATABASE_URL and not (
        settings.DATABASE_URL.startswith("postgres://")
        or settings.DATABASE_URL.startswith("postgresql://")
        or settings.DATABASE_URL.startswith("postgresql+psycopg2://")
    ):
        errors.append("DATABASE_URL must use a PostgreSQL connection scheme.")

    if settings.APP_SECRET_KEY and len(settings.APP_SECRET_KEY.strip()) < 32:
        errors.append("APP_SECRET_KEY must be at least 32 characters long.")

    if settings.is_production:
        has_https_email = bool(
            (settings.BREVO_API_KEY and settings.BREVO_API_KEY.strip())
            or (settings.RESEND_API_KEY and settings.RESEND_API_KEY.strip())
        )
        has_smtp_auth = bool(settings.SMTP_USERNAME and settings.SMTP_PASSWORD)
        if not has_https_email and not has_smtp_auth:
            errors.append(
                "Email delivery credentials (BREVO_API_KEY, RESEND_API_KEY, or SMTP_USERNAME/SMTP_PASSWORD) are required in production."
            )

    if errors:
        raise RuntimeError(
            "Invalid environment configuration:\n- " + "\n- ".join(errors)
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
