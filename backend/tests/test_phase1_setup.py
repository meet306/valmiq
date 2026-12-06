"""Phase 1 tests covering structure, configuration, FastAPI, SQLAlchemy models, and Alembic."""

from pathlib import Path
import subprocess
import sys
import uuid

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event, inspect
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

from app import models  # noqa: F401
from app.core.config import Settings, validate_startup_config
from app.core.database import Base, get_db
from app.main import create_app
from app.models import (
    Department,
    Organization,
    Permission,
    Role,
    User,
    UserPermission,
    UserRole,
    UserStatus,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _make_valid_settings(**overrides) -> Settings:
    defaults = {
        "ENVIRONMENT": "development",
        "APP_NAME": "Velmiq",
        "DATABASE_URL": "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        "APP_SECRET_KEY": "a" * 32,
        "FRONTEND_URL": "http://localhost:5173",
        "BACKEND_URL": "http://localhost:8000",
        "SUPERADMIN_USERNAME": "superadmin",
        "SUPERADMIN_EMAIL": "superadmin@velmiq.local",
        "SUPERADMIN_PASSWORD": "StrongTestPassword123!",
        "SMTP_HOST": "localhost",
        "SMTP_PORT": 587,
        "SMTP_FROM_EMAIL": "noreply@velmiq.local",
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _create_sqlite_session(tmp_path: Path):
    db_path = tmp_path / "phase1_test.db"
    engine = create_engine(
        f"sqlite:///{db_path}", connect_args={"check_same_thread": False}
    )

    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    session_local = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    session = session_local()
    for role_name in UserRole:
        session.add(
            Role(
                name=role_name.value,
                description=f"System role {role_name.value}",
                is_system=True,
            )
        )
    session.commit()
    return engine, session


def test_required_tables_exist_in_metadata() -> None:
    expected_tables = {
        "organizations",
        "users",
        "roles",
        "permissions",
        "user_permissions",
        "invitation_tokens",
        "password_reset_tokens",
        "user_sessions",
        "departments",
        "audit_logs",
    }
    assert expected_tables.issubset(set(Base.metadata.tables.keys()))


def test_startup_config_validation() -> None:
    validate_startup_config(_make_valid_settings())

    with pytest.raises(RuntimeError, match="DATABASE_URL"):
        validate_startup_config(
            _make_valid_settings(DATABASE_URL="mysql://user:pass@localhost/db")
        )

    with pytest.raises(RuntimeError, match="APP_SECRET_KEY"):
        validate_startup_config(_make_valid_settings(APP_SECRET_KEY="short"))

    with pytest.raises(RuntimeError, match="SUPERADMIN_EMAIL"):
        validate_startup_config(_make_valid_settings(SUPERADMIN_EMAIL=""))


def test_fastapi_health_endpoint(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:test@localhost:5432/velmiq"
    )
    monkeypatch.setenv("APP_SECRET_KEY", "x" * 32)
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")
    monkeypatch.setenv("BACKEND_URL", "http://localhost:8000")
    monkeypatch.setenv("SUPERADMIN_USERNAME", "superadmin")
    monkeypatch.setenv("SUPERADMIN_EMAIL", "superadmin@velmiq.local")
    monkeypatch.setenv("SUPERADMIN_PASSWORD", "StrongTestPassword123!")
    monkeypatch.setenv("SMTP_HOST", "localhost")
    monkeypatch.setenv("SMTP_FROM_EMAIL", "noreply@velmiq.local")

    from app.core.config import get_settings

    get_settings.cache_clear()

    engine, session = _create_sqlite_session(tmp_path)
    app = create_app()

    def override_get_db():
        try:
            yield session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json() == {
            "status": "ok",
            "database": "connected",
            "service": "velmiq",
        }

    session.close()
    engine.dispose()
    get_settings.cache_clear()


def test_model_constraints_for_multi_tenancy_and_rbac(tmp_path: Path) -> None:
    engine, session = _create_sqlite_session(tmp_path)

    org_a = Organization(
        name="Org Alpha",
        organization_code="ALPHA",
        official_email="contact@alpha.example",
    )
    org_b = Organization(
        name="Org Beta",
        organization_code="BETA",
        official_email="contact@beta.example",
    )
    session.add_all([org_a, org_b])
    session.commit()

    # Non-superadmin user without organization_id must violate check constraint.
    orphan_employee = User(
        organization_id=None,
        full_name="Orphan User",
        email="orphan@example.com",
        employee_id="EMP-001",
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.PENDING.value,
    )
    session.add(orphan_employee)
    with pytest.raises(IntegrityError):
        session.commit()
    session.rollback()

    # Superadmin user with organization_id must violate check constraint.
    bad_superadmin = User(
        organization_id=org_a.id,
        full_name="Invalid Superadmin",
        email="sa@example.com",
        employee_id="sa",
        role=UserRole.SUPERADMIN.value,
        status=UserStatus.ACTIVE.value,
    )
    session.add(bad_superadmin)
    with pytest.raises(IntegrityError):
        session.commit()
    session.rollback()

    # Same email & employee_id allowed across different organizations.
    emp_a = User(
        organization_id=org_a.id,
        full_name="Alice Alpha",
        email="shared@example.com",
        employee_id="EMP-100",
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.PENDING.value,
    )
    emp_b = User(
        organization_id=org_b.id,
        full_name="Alice Beta",
        email="shared@example.com",
        employee_id="EMP-100",
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.PENDING.value,
    )
    session.add_all([emp_a, emp_b])
    session.commit()

    # Duplicate email within the same organization must fail.
    dup_email = User(
        organization_id=org_a.id,
        full_name="Duplicate Email",
        email="shared@example.com",
        employee_id="EMP-101",
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.PENDING.value,
    )
    session.add(dup_email)
    with pytest.raises(IntegrityError):
        session.commit()
    session.rollback()

    # Duplicate permission assignment for a user must fail.
    perm = Permission(
        permission_name="employee.view",
        permission_group="EMPLOYEE",
        description="View employees",
    )
    session.add(perm)
    session.commit()

    session.add(UserPermission(user_id=emp_a.id, permission_id=perm.id))
    session.commit()

    session.add(UserPermission(user_id=emp_a.id, permission_id=perm.id))
    with pytest.raises(IntegrityError):
        session.commit()
    session.rollback()

    # Department uniqueness per organization.
    dept = Department(organization_id=org_a.id, name="Engineering")
    session.add(dept)
    session.commit()
    session.add(Department(organization_id=org_a.id, name="Engineering"))
    with pytest.raises(IntegrityError):
        session.commit()
    session.rollback()

    session.close()
    engine.dispose()


def test_alembic_upgrade_downgrade_and_postgresql_sql(tmp_path: Path) -> None:
    alembic_cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_DIR / "migrations"))

    # Verify offline PostgreSQL DDL generation succeeds.
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_DIR / "alembic.ini"),
            "-x",
            "dummy=1",
            "upgrade",
            "head",
            "--sql",
        ],
        cwd=str(BACKEND_DIR),
        env={
            **dict(**__import__("os").environ),
            "DATABASE_URL": "postgresql+psycopg2://postgres:test@localhost:5432/velmiq_test",
        },
        capture_output=True,
        text=True,
        check=False,
    )
    assert result.returncode == 0, result.stderr
    assert "CREATE TABLE organizations" in result.stdout
    assert "CREATE TABLE audit_logs" in result.stdout
    assert "INSERT INTO roles" in result.stdout

    # Verify live upgrade and downgrade cycle on a temporary database.
    db_file = tmp_path / "alembic_cycle.db"
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_file}")

    command.upgrade(alembic_cfg, "head")
    engine = create_engine(f"sqlite:///{db_file}")
    tables = set(inspect(engine).get_table_names())
    assert {
        "organizations",
        "roles",
        "permissions",
        "departments",
        "users",
        "user_permissions",
        "user_sessions",
        "invitation_tokens",
        "password_reset_tokens",
        "audit_logs",
        "alembic_version",
    }.issubset(tables)
    engine.dispose()

    command.downgrade(alembic_cfg, "base")
    engine = create_engine(f"sqlite:///{db_file}")
    remaining = set(inspect(engine).get_table_names())
    assert "organizations" not in remaining
    assert "users" not in remaining
    engine.dispose()
