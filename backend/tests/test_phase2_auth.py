"""Phase 2 tests for Superadmin bootstrap, authentication, sessions, CSRF, and org resolution."""

from pathlib import Path

from fastapi import Depends
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.core.dependencies import get_current_organization
from app.core.rate_limit import rate_limiter
from app.core.security import hash_password, verify_password
from app.main import create_app
from app.models import (
    AuditLog,
    Organization,
    OrganizationStatus,
    Role,
    User,
    UserRole,
    UserSession,
    UserStatus,
)
from app.services.superadmin_service import initialize_superadmin


def _make_settings(**overrides) -> Settings:
    defaults = {
        "ENVIRONMENT": "development",
        "APP_NAME": "Velmiq",
        "DATABASE_URL": "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        "APP_SECRET_KEY": "test_secret_key_for_velmiq_phase2_at_least_32_chars",
        "FRONTEND_URL": "http://localhost:5173",
        "BACKEND_URL": "http://localhost:8000",
        "SUPERADMIN_USERNAME": "velmiq_root",
        "SUPERADMIN_EMAIL": "root@velmiq.local",
        "SUPERADMIN_PASSWORD": "RootPassword!2026",
        "SMTP_HOST": "localhost",
        "SMTP_PORT": 587,
        "SMTP_FROM_EMAIL": "noreply@velmiq.local",
    }
    defaults.update(overrides)
    return Settings(**defaults)


@pytest.fixture()
def test_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase2_test.db"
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

    seed_db = session_local()
    for role_name in UserRole:
        seed_db.add(
            Role(
                name=role_name.value,
                description=f"Role {role_name.value}",
                is_system=True,
            )
        )
    seed_db.commit()
    seed_db.close()

    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test"
    )
    monkeypatch.setenv(
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase2_at_least_32_chars"
    )
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")
    monkeypatch.setenv("BACKEND_URL", "http://localhost:8000")
    monkeypatch.setenv("SUPERADMIN_USERNAME", "velmiq_root")
    monkeypatch.setenv("SUPERADMIN_EMAIL", "root@velmiq.local")
    monkeypatch.setenv("SUPERADMIN_PASSWORD", "RootPassword!2026")
    monkeypatch.setenv("SMTP_HOST", "localhost")
    monkeypatch.setenv("SMTP_FROM_EMAIL", "noreply@velmiq.local")

    get_settings.cache_clear()
    app = create_app()

    # Probe route to verify get_current_organization dependency directly.
    @app.get("/api/test/current-org")
    def read_current_org(org: Organization = Depends(get_current_organization)):
        return {"id": str(org.id), "organization_code": org.organization_code}

    def override_get_db():
        db = session_local()
        try:
            yield db
        except Exception:
            db.rollback()
            raise
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    yield app, session_local

    engine.dispose()
    get_settings.cache_clear()
    rate_limiter.reset()


def test_superadmin_initialization_idempotency_and_rotation(test_env) -> None:
    _, session_local = test_env
    db: Session = session_local()

    initial_settings = _make_settings()
    user1, action1 = initialize_superadmin(db, initial_settings)
    assert action1 == "created"
    assert user1.role == UserRole.SUPERADMIN.value
    assert user1.organization_id is None
    assert user1.password_hash is not None
    assert user1.password_hash.startswith("$argon2")
    assert verify_password("RootPassword!2026", user1.password_hash)

    # Re-running with changed password in env must NOT overwrite existing password.
    changed_settings = _make_settings(SUPERADMIN_PASSWORD="ChangedPass!9999")
    user2, action2 = initialize_superadmin(db, changed_settings)
    assert action2 == "unchanged"
    assert user2.id == user1.id
    assert verify_password("RootPassword!2026", user2.password_hash)
    assert not verify_password("ChangedPass!9999", user2.password_hash)

    # Controlled rotation updates credentials and revokes active sessions.
    user3, action3 = initialize_superadmin(
        db, changed_settings, rotate_credentials=True
    )
    assert action3 == "rotated"
    assert user3.id == user1.id
    assert verify_password("ChangedPass!9999", user3.password_hash)

    logs = db.scalars(select(AuditLog)).all()
    actions = {log.action for log in logs}
    assert {"SUPERADMIN_INITIALIZED", "SUPERADMIN_CREDENTIALS_ROTATED"}.issubset(
        actions
    )
    db.close()


def test_superadmin_login_and_isolation_from_org_login(test_env) -> None:
    app, session_local = test_env
    db = session_local()
    initialize_superadmin(db, _make_settings())

    org = Organization(
        name="Acme Corp",
        organization_code="ACME",
        official_email="admin@acme.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add(org)
    db.commit()
    db.close()

    with TestClient(app) as client:
        # Superadmin cannot log in via organization login endpoint.
        blocked = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ACME",
                "identifier": "velmiq_root",
                "password": "RootPassword!2026",
            },
        )
        assert blocked.status_code == 401

        # Superadmin logs in via dedicated platform login route.
        res = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        )
        assert res.status_code == 200
        body = res.json()
        assert body["role"] == "SUPERADMIN"
        assert body["organization_id"] is None
        assert "velmiq_session" in client.cookies
        assert "velmiq_csrf" in client.cookies

        me_res = client.get("/api/auth/me")
        assert me_res.status_code == 200
        assert me_res.json()["email"] == "root@velmiq.local"

        # Superadmin has no organization tenant context.
        org_ctx_res = client.get("/api/test/current-org")
        assert org_ctx_res.status_code == 403


def test_organization_login_csrf_rotation_and_revocation(test_env) -> None:
    app, session_local = test_env
    db = session_local()

    org_a = Organization(
        name="Alpha Org",
        organization_code="ALPHA",
        official_email="contact@alpha.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_b = Organization(
        name="Beta Org",
        organization_code="BETA",
        official_email="contact@beta.test",
        status=OrganizationStatus.SUSPENDED.value,
    )
    db.add_all([org_a, org_b])
    db.flush()

    emp_a = User(
        organization_id=org_a.id,
        full_name="Jane Alpha",
        email="jane@alpha.test",
        employee_id="EMP-01",
        password_hash=hash_password("EmployeePass!2026"),
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    pending_emp = User(
        organization_id=org_a.id,
        full_name="Pending User",
        email="pending@alpha.test",
        employee_id="EMP-02",
        password_hash=None,
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.PENDING.value,
        is_verified=False,
    )
    emp_b = User(
        organization_id=org_b.id,
        full_name="Bob Beta",
        email="bob@beta.test",
        employee_id="EMP-01",
        password_hash=hash_password("EmployeePass!2026"),
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    db.add_all([emp_a, pending_emp, emp_b])
    db.commit()
    emp_a_id = emp_a.id
    db.close()

    with TestClient(app) as client:
        # Login selector only shows ACTIVE organizations.
        orgs_res = client.get("/api/auth/organizations")
        assert orgs_res.status_code == 200
        codes = [o["organization_code"] for o in orgs_res.json()]
        assert codes == ["ALPHA"]

        # Employee from Org A cannot use Superadmin login.
        sa_attempt = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "jane@alpha.test", "password": "EmployeePass!2026"},
        )
        assert sa_attempt.status_code == 401

        # Pending user cannot log in.
        pending_attempt = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ALPHA",
                "identifier": "pending@alpha.test",
                "password": "AnyPassword!2026",
            },
        )
        assert pending_attempt.status_code == 401

        # User in suspended organization cannot log in.
        suspended_attempt = client.post(
            "/api/auth/login",
            json={
                "organization_code": "BETA",
                "identifier": "bob@beta.test",
                "password": "EmployeePass!2026",
            },
        )
        assert suspended_attempt.status_code == 403

        # User from Org A cannot log in under Org B.
        wrong_org_attempt = client.post(
            "/api/auth/login",
            json={
                "organization_code": "BETA",
                "identifier": "jane@alpha.test",
                "password": "EmployeePass!2026",
            },
        )
        assert wrong_org_attempt.status_code == 401

        # Successful login for Org A employee using employee_id.
        login_res = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ALPHA",
                "identifier": "EMP-01",
                "password": "EmployeePass!2026",
            },
        )
        assert login_res.status_code == 200
        first_session_cookie = client.cookies.get("velmiq_session")
        csrf_token = login_res.json()["csrf_token"]

        # Organization context resolves strictly from authenticated session.
        org_res = client.get("/api/test/current-org")
        assert org_res.status_code == 200
        assert org_res.json()["organization_code"] == "ALPHA"

        # Re-logging in rotates session ID and revokes the previous session.
        login_res_2 = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ALPHA",
                "identifier": "jane@alpha.test",
                "password": "EmployeePass!2026",
            },
        )
        assert login_res_2.status_code == 200
        second_session_cookie = client.cookies.get("velmiq_session")
        assert second_session_cookie != first_session_cookie
        csrf_token = login_res_2.json()["csrf_token"]

        db_check = session_local()
        sessions = db_check.scalars(
            select(UserSession).where(UserSession.user_id == emp_a_id)
        ).all()
        assert len(sessions) == 2
        assert sum(1 for s in sessions if s.revoked_at is None) == 1
        db_check.close()

        # Mutating request without CSRF token must fail.
        no_csrf = client.post("/api/auth/logout")
        assert no_csrf.status_code == 403

        # Mutating request with valid CSRF token succeeds and invalidates session.
        logout_res = client.post(
            "/api/auth/logout", headers={"X-CSRF-Token": csrf_token}
        )
        assert logout_res.status_code == 200
        assert client.get("/api/auth/me").status_code == 401


def test_session_invalidated_immediately_when_user_deactivated(test_env) -> None:
    app, session_local = test_env
    db = session_local()

    org = Organization(
        name="Gamma Org",
        organization_code="GAMMA",
        official_email="contact@gamma.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add(org)
    db.flush()

    user = User(
        organization_id=org.id,
        full_name="Gamma User",
        email="user@gamma.test",
        employee_id="GAM-01",
        password_hash=hash_password("GammaPass!2026"),
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    db.add(user)
    db.commit()
    user_id = user.id
    db.close()

    with TestClient(app) as client:
        res = client.post(
            "/api/auth/login",
            json={
                "organization_code": "GAMMA",
                "identifier": "user@gamma.test",
                "password": "GammaPass!2026",
            },
        )
        assert res.status_code == 200
        assert client.get("/api/auth/me").status_code == 200

        # Deactivate user in DB; next request must immediately fail and revoke session.
        db_update = session_local()
        target = db_update.scalar(select(User).where(User.id == user_id))
        target.status = UserStatus.DEACTIVATED.value
        db_update.commit()
        db_update.close()

        assert client.get("/api/auth/me").status_code == 401


def test_login_rate_limiting(test_env) -> None:
    app, _ = test_env
    with TestClient(app) as client:
        for _ in range(10):
            r = client.post(
                "/api/auth/login",
                json={
                    "organization_code": "NONEXISTENT",
                    "identifier": "nobody@test.local",
                    "password": "WrongPassword!1",
                },
            )
            assert r.status_code == 401

        blocked = client.post(
            "/api/auth/login",
            json={
                "organization_code": "NONEXISTENT",
                "identifier": "nobody@test.local",
                "password": "WrongPassword!1",
            },
        )
        assert blocked.status_code == 429


def test_unified_login_auto_detects_role_and_organization(test_env) -> None:
    app, session_local = test_env
    db = session_local()
    initialize_superadmin(db, _make_settings())

    org_one = Organization(
        name="Northwind AI",
        organization_code="NORTH",
        official_email="contact@north.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_two = Organization(
        name="Southwind AI",
        organization_code="SOUTH",
        official_email="contact@south.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add_all([org_one, org_two])
    db.flush()

    org_admin = User(
        organization_id=org_one.id,
        full_name="North Admin",
        email="admin@north.test",
        employee_id="N-ADM-1",
        password_hash=hash_password("NorthAdmin!2026"),
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    emp_one = User(
        organization_id=org_one.id,
        full_name="North Employee",
        email="alex@north.test",
        employee_id="EMP-SHARED",
        password_hash=hash_password("NorthEmp!2026"),
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    emp_two = User(
        organization_id=org_two.id,
        full_name="South Employee",
        email="sam@south.test",
        employee_id="EMP-SHARED",
        password_hash=hash_password("SouthEmp!2026"),
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    db.add_all([org_admin, emp_one, emp_two])
    db.commit()
    db.close()

    with TestClient(app) as client:
        # 1. Superadmin logs in via unified /api/auth/login using email (no org).
        sa_res = client.post(
            "/api/auth/login",
            json={
                "identifier": "root@velmiq.local",
                "password": "RootPassword!2026",
            },
        )
        assert sa_res.status_code == 200
        assert sa_res.json()["role"] == UserRole.SUPERADMIN.value
        assert sa_res.json()["organization_id"] is None

        # 2. Organization Admin auto-detects NORTH org by email.
        admin_res = client.post(
            "/api/auth/login",
            json={
                "identifier": "admin@north.test",
                "password": "NorthAdmin!2026",
            },
        )
        assert admin_res.status_code == 200
        assert admin_res.json()["role"] == UserRole.ORGANIZATION_ADMIN.value
        assert admin_res.json()["organization"]["organization_code"] == "NORTH"

        # 3. Employee auto-detects SOUTH org by email.
        emp_res = client.post(
            "/api/auth/login",
            json={
                "identifier": "sam@south.test",
                "password": "SouthEmp!2026",
            },
        )
        assert emp_res.status_code == 200
        assert emp_res.json()["role"] == UserRole.EMPLOYEE.value
        assert emp_res.json()["organization"]["organization_code"] == "SOUTH"

        # 4. Shared employee_id across two orgs resolves to NORTH by matching password.
        shared_res = client.post(
            "/api/auth/login",
            json={
                "identifier": "EMP-SHARED",
                "password": "NorthEmp!2026",
            },
        )
        assert shared_res.status_code == 200
        assert shared_res.json()["email"] == "alex@north.test"
        assert shared_res.json()["organization"]["organization_code"] == "NORTH"

        # 5. Wrong password returns 401 without leaking organization.
        bad_res = client.post(
            "/api/auth/login",
            json={
                "identifier": "alex@north.test",
                "password": "WrongPassword!2026",
            },
        )
        assert bad_res.status_code == 401
