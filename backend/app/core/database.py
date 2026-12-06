"""SQLAlchemy engine, session factory, and declarative base for PostgreSQL."""

from collections.abc import Generator
from functools import lru_cache

from sqlalchemy import Engine, create_engine, event
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings
from app.core.tenant import apply_rls_on_connection


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""


@event.listens_for(Session, "after_begin")
def _apply_rls_after_begin(session: Session, _transaction, connection) -> None:
    """Re-apply tenant RLS context automatically on every new PostgreSQL transaction."""
    context = session.info.get("rls_context")
    if context:
        apply_rls_on_connection(connection, context)


def normalize_database_url(database_url: str) -> str:
    """Normalize managed Postgres URLs (postgres:// / postgresql://) to psycopg2."""
    if database_url.startswith("postgres://"):
        return "postgresql+psycopg2://" + database_url[len("postgres://") :]
    if database_url.startswith("postgresql://"):
        return "postgresql+psycopg2://" + database_url[len("postgresql://") :]
    return database_url


@lru_cache
def get_engine(database_url: str) -> Engine:
    """Create and cache a configured SQLAlchemy engine for the database URL."""
    normalized = normalize_database_url(database_url)
    connect_args = {}
    if normalized.startswith("sqlite"):
        connect_args["check_same_thread"] = False

    return create_engine(
        normalized,
        pool_pre_ping=True,
        connect_args=connect_args,
    )


def get_session_factory(database_url: str | None = None) -> sessionmaker[Session]:
    """Create a sessionmaker bound to the configured database URL."""
    url = database_url or get_settings().DATABASE_URL
    if not url:
        raise RuntimeError("DATABASE_URL is not configured.")
    engine = get_engine(url)
    return sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """Yield a transactional SQLAlchemy session per request."""
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
