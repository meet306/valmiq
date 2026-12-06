"""Phase 6 security tests for tenant isolation, IDOR, escalation, audit logs, and RLS."""

from pathlib import Path
import subprocess
import sys

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.core.rate_limit import rate_limiter
from app.core.security import hash_password
from app.main import create_app
from app.models import (
    AuditLog,
    Department,
    InvitationToken,
    Organization,
    OrganizationStatus,
    Permission,
    Role,
    User,
    UserPermission,
    UserRole,
    UserStatus,
)
from app.permissions.rbac import seed_permissions
from app.services.audit_service import sanitize_audit_metadata
from app.services.invitation_service import issue_invitation_token
from app.services.superadmin_service import initialize_superadmin

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _settings() -> Settings:
    return Settings(
        ENVIRONMENT="development",
        APP_NAME="Velmiq",
        DATABASE_URL="postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        APP_SECRET_KEY="test_secret_key_for_velmiq_phase6_at_least_32_chars",
        FRONTEND_URL="http://localhost:5173",
        BACKEND_URL="http://localhost:8000",
        SUPERADMIN_USERNAME="velmiq_root",
        SUPERADMIN_EMAIL="root@velmiq.local",
        SUPERADMIN_PASSWORD="RootPassword!2026",
        SMTP_HOST="localhost",
        SMTP_PORT=587,
        SMTP_FROM_EMAIL="noreply@velmiq.local",
    )


@pytest.fixture()
def security_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase6_security.db"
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

    db = session_local()
    for role_name in UserRole:
        db.add(
            Role(
                name=role_name.value,
                description=f"Role {role_name.value}",
                is_system=True,
            )
        )
    db.commit()
    seed_permissions(db)
    initialize_superadmin(db, _settings())

    org_a = Organization(
        name="Org Alpha",
        organization_code="ALPHA",
        official_email="ops@alpha.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_b = Organization(
        name="Org Beta",
        organization_code="BETA",
        official_email="ops@beta.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add_all([org_a, org_b])
    db.flush()

    dept_b = Department(organization_id=org_b.id, name="Beta Finance")
    db.add(dept_b)
    db.flush()

    pw = hash_password("SecurityPass!2026")
    admin_a = User(
        organization_id=org_a.id,
        full_name="Alpha Admin",
        email="admin@alpha.example.com",
        employee_id="ADM-A",
        password_hash=pw,
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    sub_a = User(
        organization_id=org_a.id,
        full_name="Alpha Sub",
        email="sub@alpha.example.com",
        employee_id="SUB-A",
        password_hash=pw,
        role=UserRole.SUB_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    emp_a = User(
        organization_id=org_a.id,
        full_name="Alpha Employee",
        email="emp@alpha.example.com",
        employee_id="EMP-A",
        password_hash=pw,
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    admin_b = User(
        organization_id=org_b.id,
        full_name="Beta Admin",
        email="admin@beta.example.com",
        employee_id="ADM-B",
        password_hash=pw,
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    sub_b = User(
        organization_id=org_b.id,
        full_name="Beta Sub",
        email="sub@beta.example.com",
        employee_id="SUB-B",
        password_hash=pw,
        role=UserRole.SUB_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    pending_b = User(
        organization_id=org_b.id,
        full_name="Beta Pending",
        email="pending@beta.example.com",
        employee_id="EMP-B2",
        password_hash=None,
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.PENDING.value,
        is_verified=False,
    )
    db.add_all([admin_a, sub_a, emp_a, admin_b, sub_b, pending_b])
    db.flush()

    perm_emp_view = db.scalar(
        select(Permission).where(Permission.permission_name == "employee.view")
    )
    db.add(
        UserPermission(
            user_id=sub_a.id,
            permission_id=perm_emp_view.id,
            granted_by=admin_a.id,
        )
    )
    inv_b, _ = issue_invitation_token(
        db, _settings(), pending_b, created_by=admin_b.id
    )
    db.add(
        AuditLog(
            organization_id=org_b.id,
            actor_user_id=admin_b.id,
            action="BETA_SECRET_EVENT",
            target_type="USER",
            target_id=str(pending_b.id),
            description="Secret event belonging exclusively to Beta Org.",
        )
    )
    db.commit()

    ids = {
        "org_a": str(org_a.id),
        "org_b": str(org_b.id),
        "dept_b": str(dept_b.id),
        "sub_b": str(sub_b.id),
        "emp_a": str(emp_a.id),
        "inv_b": str(inv_b.id),
    }
    db.close()

    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test"
    )
    monkeypatch.setenv(
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase6_at_least_32_chars"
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

    def override_get_db():
        s = session_local()
        try:
            yield s
        except Exception:
            s.rollback()
            raise
        finally:
            s.close()

    app.dependency_overrides[get_db] = override_get_db

    yield app, session_local, ids

    engine.dispose()
    get_settings.cache_clear()
    rate_limiter.reset()


def _login_org(client: TestClient, org_code: str, email: str) -> str:
    res = client.post(
        "/api/auth/login",
        json={
            "organization_code": org_code,
            "identifier": email,
            "password": "SecurityPass!2026",
        },
    )
    assert res.status_code == 200
    return res.json()["csrf_token"]


def test_cross_organization_idor_and_tenant_switching_blocked(security_env) -> None:
    app, _, ids = security_env

    with TestClient(app) as client:
        csrf_a = _login_org(client, "ALPHA", "admin@alpha.example.com")

        # Cannot access Org B user, subadmin permissions, department, or invitation.
        assert client.get(f"/api/users/{ids['sub_b']}").status_code == 404
        assert (
            client.patch(
                f"/api/users/{ids['sub_b']}",
                headers={"X-CSRF-Token": csrf_a},
                json={"full_name": "Cross Tenant Tamper"},
            ).status_code
            == 404
        )
        assert (
            client.get(f"/api/subadmins/{ids['sub_b']}/permissions").status_code == 404
        )
        assert (
            client.put(
                f"/api/subadmins/{ids['sub_b']}/permissions",
                headers={"X-CSRF-Token": csrf_a},
                json={"permissions": ["employee.view"]},
            ).status_code
            == 404
        )
        assert (
            client.patch(
                f"/api/departments/{ids['dept_b']}",
                headers={"X-CSRF-Token": csrf_a},
                json={"name": "Hijacked Dept"},
            ).status_code
            == 404
        )
        assert (
            client.delete(
                f"/api/departments/{ids['dept_b']}",
                headers={"X-CSRF-Token": csrf_a},
            ).status_code
            == 404
        )
        assert (
            client.post(
                f"/api/invitations/{ids['inv_b']}/resend",
                headers={"X-CSRF-Token": csrf_a},
            ).status_code
            == 404
        )

        # Query parameter organization_id cannot switch tenant on users or audit logs.
        users_list = client.get(f"/api/users?organization_id={ids['org_b']}")
        assert users_list.status_code == 200
        assert all(
            item["organization_id"] == ids["org_a"]
            for item in users_list.json()["items"]
        )

        audit_switch = client.get(f"/api/audit-logs?organization_id={ids['org_b']}")
        assert audit_switch.status_code == 403


def test_role_escalation_unauthorized_creation_and_dashboards(security_env) -> None:
    app, session_local, ids = security_env

    with TestClient(app) as client:
        # Unauthenticated dashboard access fails.
        assert client.get("/api/superadmin/dashboard").status_code == 401
        assert client.get("/api/organization/dashboard").status_code == 401
        assert client.get("/api/audit-logs").status_code == 401

        # Employee blocked from dashboards, user creation, and audit logs.
        csrf_emp = _login_org(client, "ALPHA", "emp@alpha.example.com")
        assert client.get("/api/superadmin/dashboard").status_code == 403
        assert client.get("/api/organization/dashboard").status_code == 403
        assert client.get("/api/audit-logs").status_code == 403
        assert (
            client.post(
                "/api/users",
                headers={"X-CSRF-Token": csrf_emp},
                json={
                    "full_name": "Rogue Employee",
                    "employee_id": "EMP-R1",
                    "email": "rogue@alpha.example.com",
                },
            ).status_code
            == 403
        )

        # Self-profile update ignores any attempt to inject role or organization_id.
        self_patch = client.patch(
            "/api/users/me",
            headers={"X-CSRF-Token": csrf_emp},
            json={
                "full_name": "Alpha Employee",
                "role": "SUPERADMIN",
                "organization_id": ids["org_b"],
            },
        )
        assert self_patch.status_code == 200
        assert self_patch.json()["role"] == "EMPLOYEE"
        assert self_patch.json()["organization_id"] == ids["org_a"]

        # Sub Admin with only employee.view cannot create users or subadmins or read audit logs.
        csrf_sub = _login_org(client, "ALPHA", "sub@alpha.example.com")
        assert client.get("/api/audit-logs").status_code == 403
        assert (
            client.post(
                "/api/users",
                headers={"X-CSRF-Token": csrf_sub},
                json={
                    "full_name": "Blocked Emp",
                    "employee_id": "EMP-BLK",
                    "email": "blk@alpha.example.com",
                },
            ).status_code
            == 403
        )
        assert (
            client.post(
                "/api/subadmins",
                headers={"X-CSRF-Token": csrf_sub},
                json={
                    "full_name": "Blocked Sub",
                    "employee_id": "SUB-BLK",
                    "email": "subblk@alpha.example.com",
                    "permissions": ["employee.view"],
                },
            ).status_code
            == 403
        )


def test_audit_logs_isolation_and_sensitive_data_hygiene(security_env) -> None:
    app, session_local, ids = security_env

    # Verify sanitizer removes sensitive metadata keys.
    cleaned = sanitize_audit_metadata(
        {
            "role": "EMPLOYEE",
            "password_hash": "secret",
            "raw_token": "tok123",
            "session_id": "sess123",
            "ip_address": "127.0.0.1",
        }
    )
    assert cleaned == {"role": "EMPLOYEE", "ip_address": "127.0.0.1"}

    with TestClient(app) as client:
        # Org A Admin only sees Org A audit logs (never Beta's BETA_SECRET_EVENT).
        _login_org(client, "ALPHA", "admin@alpha.example.com")
        org_a_logs = client.get("/api/audit-logs")
        assert org_a_logs.status_code == 200
        actions_a = {item["action"] for item in org_a_logs.json()["items"]}
        assert "BETA_SECRET_EVENT" not in actions_a
        assert all(
            item["organization_id"] == ids["org_a"]
            for item in org_a_logs.json()["items"]
        )

        # Superadmin can view platform-wide logs and filter by organization_id.
        sa_res = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        )
        assert sa_res.status_code == 200
        sa_all = client.get("/api/audit-logs")
        assert sa_all.status_code == 200
        assert any(
            item["action"] == "BETA_SECRET_EVENT"
            for item in sa_all.json()["items"]
        )

        sa_beta = client.get(f"/api/audit-logs?organization_id={ids['org_b']}")
        assert sa_beta.status_code == 200
        assert all(
            item["organization_id"] == ids["org_b"]
            for item in sa_beta.json()["items"]
        )

    # Confirm no password hashes or raw secrets were persisted in audit_logs.
    db = session_local()
    logs = db.scalars(select(AuditLog)).all()
    for entry in logs:
        assert "$argon2" not in entry.description
        if entry.metadata_json:
            for key in entry.metadata_json:
                assert "password" not in key.lower()
                assert "token" not in key.lower()
                assert "session" not in key.lower()
    db.close()


def test_alembic_postgresql_rls_sql_generation() -> None:
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_DIR / "alembic.ini"),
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
    assert "ALTER TABLE users ENABLE ROW LEVEL SECURITY;" in result.stdout
    assert "ALTER TABLE users FORCE ROW LEVEL SECURITY;" in result.stdout
    assert "CREATE POLICY tenant_isolation_users ON users" in result.stdout
    assert "CREATE POLICY tenant_isolation_audit_logs ON audit_logs" in result.stdout
