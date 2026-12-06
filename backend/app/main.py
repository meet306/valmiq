"""FastAPI application entry point for Velmiq."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings, validate_startup_config
from app.core.database import get_db
from app.routes import (
    analytics,
    audit_logs,
    auth,
    departments,
    invitations,
    learning,
    organizations,
    permissions,
    superadmin,
    users,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Validate required environment configuration on application startup."""
    settings = get_settings()
    validate_startup_config(settings)
    yield


def create_app() -> FastAPI:
    """Construct and configure the FastAPI application."""
    settings = get_settings()

    application = FastAPI(
        title=settings.APP_NAME,
        description="Velmiq Multi-Tenant AI Skills Assessment & Learning Platform",
        version="0.1.0",
        lifespan=lifespan,
    )

    allowed_origins = [settings.FRONTEND_URL] if settings.FRONTEND_URL else []
    application.add_middleware(
        CORSMiddleware,
        allow_origins=allowed_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-CSRF-Token"],
    )

    @application.get("/api/health", tags=["Health"])
    def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
        """Verify application and PostgreSQL database connectivity."""
        try:
            db.execute(text("SELECT 1"))
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database connection failed.",
            ) from exc

        return {
            "status": "ok",
            "database": "connected",
            "service": "velmiq",
        }

    application.include_router(auth.router)
    application.include_router(permissions.router)
    application.include_router(superadmin.router)
    application.include_router(organizations.router)
    application.include_router(users.router)
    application.include_router(users.subadmins_router)
    application.include_router(departments.router)
    application.include_router(invitations.router)
    application.include_router(audit_logs.router)
    application.include_router(learning.router)
    application.include_router(analytics.router)

    return application


app = create_app()
