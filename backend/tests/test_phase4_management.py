"""Phase 4 tests for Organization, Admin, Employee, Sub Admin, and Department management."""

from pathlib import Path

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
    InvitationToken,
    Organization,
    OrganizationStatus,
    Role,
    User,
    UserRole,
    UserSession,
    UserStatus,
)
from app.permissions.rbac import seed_permissions
from app.services.superadmin_service import initialize_superadmin


def _settings() -> Settings:
    return Settings(
        ENVIRONMENT="development",
        APP_NAME="Velmiq",
        DATABASE_URL="postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        APP_SECRET_KEY="test_secret_key_for_velmiq_phase4_at_least_32_chars",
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
def mgmt_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase4_test.db"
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
    db.close()

    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test"
    )
    monkeypatch.setenv(
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase4_at_least_32_chars"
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

    yield app, session_local

    engine.dispose()
    get_settings.cache_clear()
    rate_limiter.reset()


def _login_superadmin(client: TestClient) -> str:
    r = client.post(
        "/api/auth/superadmin/login",
        json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
    )
    assert r.status_code == 200
    return r.json()["csrf_token"]


def _login_org_user(client: TestClient, org_code: str, identifier: str, password: str) -> str:
    r = client.post(
        "/api/auth/login",
        json={
            "organization_code": org_code,
            "identifier": identifier,
            "password": password,
        },
    )
    assert r.status_code == 200
    return r.json()["csrf_token"]


def test_superadmin_organization_creation_and_lifecycle(mgmt_env) -> None:
    app, session_local = mgmt_env

    with TestClient(app) as client:
        csrf = _login_superadmin(client)

        create_res = client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": csrf},
            json={
                "name": "Apex Industries",
                "organization_code": "apex_01",
                "official_email": "info@apex.example.com",
                "contact_number": "+1-555-0100",
                "address": "100 Main St",
                "status": "ACTIVE",
                "admin_full_name": "Alex Admin",
                "admin_email": "alex@apex.example.com",
                "admin_employee_id": "ADM-001",
            },
        )
        assert create_res.status_code == 201
        data = create_res.json()
        org_id = data["organization"]["id"]
        admin_id = data["admin"]["id"]
        assert data["organization"]["organization_code"] == "APEX_01"
        assert data["admin"]["status"] == "PENDING"
        assert data["admin"]["is_verified"] is False
        assert data["invitation_delivery_status"] in ("SENT", "FAILED")

        # Duplicate organization code rejected cleanly.
        dup_res = client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": csrf},
            json={
                "name": "Duplicate Apex",
                "organization_code": "APEX_01",
                "official_email": "dup@apex.example.com",
                "admin_full_name": "Other Admin",
                "admin_email": "other@apex.example.com",
                "admin_employee_id": "ADM-002",
            },
        )
        assert dup_res.status_code == 409

        # Verify invitation token stored hashed (not plaintext) and user has no password yet.
        db = session_local()
        admin_row = db.scalar(select(User).where(User.id == __import__("uuid").UUID(admin_id)))
        assert admin_row.password_hash is None
        inv_row = db.scalar(
            select(InvitationToken).where(InvitationToken.user_id == admin_row.id)
        )
        assert inv_row is not None
        assert len(inv_row.token_hash) == 64
        db.close()

        # Details, update, dashboard, and status suspension.
        detail_res = client.get(f"/api/superadmin/organizations/{org_id}")
        assert detail_res.status_code == 200
        assert detail_res.json()["total_users"] == 1
        assert len(detail_res.json()["admins"]) == 1

        patch_res = client.patch(
            f"/api/superadmin/organizations/{org_id}",
            headers={"X-CSRF-Token": csrf},
            json={"name": "Apex Industries Global"},
        )
        assert patch_res.status_code == 200
        assert patch_res.json()["name"] == "Apex Industries Global"

        dash_res = client.get("/api/superadmin/dashboard")
        assert dash_res.status_code == 200
        assert dash_res.json()["total_organizations"] == 1
        assert dash_res.json()["active_organizations"] == 1

        suspend_res = client.patch(
            f"/api/superadmin/organizations/{org_id}/status",
            headers={"X-CSRF-Token": csrf},
            json={"status": "SUSPENDED"},
        )
        assert suspend_res.status_code == 200
        assert suspend_res.json()["status"] == "SUSPENDED"


def test_org_admin_departments_employees_subadmins_and_delegation(mgmt_env) -> None:
    app, session_local = mgmt_env

    # Seed two active organizations with verified active Org Admins.
    db = session_local()
    org_a = Organization(
        name="Alpha Tech",
        organization_code="ALPHA",
        official_email="ops@alpha.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_b = Organization(
        name="Beta Tech",
        organization_code="BETA",
        official_email="ops@beta.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add_all([org_a, org_b])
    db.flush()

    admin_a = User(
        organization_id=org_a.id,
        full_name="Alpha Admin",
        email="admin@alpha.example.com",
        employee_id="ADM-A1",
        password_hash=hash_password("AdminPass!2026"),
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    admin_b = User(
        organization_id=org_b.id,
        full_name="Beta Admin",
        email="admin@beta.example.com",
        employee_id="ADM-B1",
        password_hash=hash_password("AdminPass!2026"),
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    db.add_all([admin_a, admin_b])
    db.commit()
    admin_a_id = admin_a.id
    db.close()

    with TestClient(app) as client:
        # Org B creates a department first (for cross-tenant IDOR check).
        csrf_b = _login_org_user(client, "BETA", "admin@beta.example.com", "AdminPass!2026")
        dept_b_res = client.post(
            "/api/departments",
            headers={"X-CSRF-Token": csrf_b},
            json={"name": "Beta Security"},
        )
        assert dept_b_res.status_code == 201
        dept_b_id = dept_b_res.json()["id"]

        # Switch to Org A Admin.
        csrf_a = _login_org_user(client, "ALPHA", "admin@alpha.example.com", "AdminPass!2026")
        # Org Admin cannot access Superadmin routes.
        assert client.get("/api/superadmin/organizations").status_code == 403

        # Create Department in Org A.
        dept_a_res = client.post(
            "/api/departments",
            headers={"X-CSRF-Token": csrf_a},
            json={"name": "Engineering", "description": "Core R&D"},
        )
        assert dept_a_res.status_code == 201
        dept_a_id = dept_a_res.json()["id"]

        # Cross-tenant department assignment must fail.
        cross_dept_emp = client.post(
            "/api/users",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "full_name": "Bad Dept Emp",
                "employee_id": "EMP-BAD",
                "email": "baddept@alpha.example.com",
                "department_id": dept_b_id,
            },
        )
        assert cross_dept_emp.status_code == 400

        # Create pending Employee in Org A.
        emp_res = client.post(
            "/api/users",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "full_name": "Eva Employee",
                "employee_id": "EMP-001",
                "email": "eva@alpha.example.com",
                "department_id": dept_a_id,
                "designation": "Software Engineer",
            },
        )
        assert emp_res.status_code == 201
        emp_id = emp_res.json()["id"]
        assert emp_res.json()["status"] == "PENDING"
        assert emp_res.json()["department_name"] == "Engineering"

        # Cannot manually activate a PENDING unverified account.
        activate_pending = client.patch(
            f"/api/users/{emp_id}/status",
            headers={"X-CSRF-Token": csrf_a},
            json={"status": "ACTIVE"},
        )
        assert activate_pending.status_code == 400

        # Create Sub Admin with limited delegated permissions.
        sub_res = client.post(
            "/api/subadmins",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "full_name": "Sam SubAdmin",
                "employee_id": "SUB-001",
                "email": "sam@alpha.example.com",
                "department_id": dept_a_id,
                "designation": "HR Coordinator",
                "permissions": [
                    "employee.view",
                    "employee.create",
                    "subadmin.view",
                    "subadmin.create",
                    "subadmin.update",
                ],
            },
        )
        assert sub_res.status_code == 201
        sub_id = sub_res.json()["id"]
        assert set(sub_res.json()["permissions"]) == {
            "employee.view",
            "employee.create",
            "subadmin.view",
            "subadmin.create",
            "subadmin.update",
        }

        # Org Dashboard reflects real counts.
        org_dash = client.get("/api/organization/dashboard")
        assert org_dash.status_code == 200
        assert org_dash.json()["total_employees"] == 1
        assert org_dash.json()["total_subadmins"] == 1
        assert org_dash.json()["total_departments"] == 1

        # Activate Sam and Eva in DB (simulating Phase 5 invitation completion) to test Sam's delegation & Eva's isolation.
        db_act = session_local()
        for uid_str, raw_pw in [(sub_id, "SubPass!2026"), (emp_id, "EmpPass!2026")]:
            u = db_act.scalar(select(User).where(User.id == __import__("uuid").UUID(uid_str)))
            u.password_hash = hash_password(raw_pw)
            u.status = UserStatus.ACTIVE.value
            u.is_verified = True
        db_act.commit()
        db_act.close()

        # Log in as Sub Admin Sam.
        csrf_sam = _login_org_user(client, "ALPHA", "sam@alpha.example.com", "SubPass!2026")

        # Sam CAN create an employee.
        emp2_res = client.post(
            "/api/users",
            headers={"X-CSRF-Token": csrf_sam},
            json={
                "full_name": "Liam Learner",
                "employee_id": "EMP-002",
                "email": "liam@alpha.example.com",
            },
        )
        assert emp2_res.status_code == 201

        # Sam CAN create a junior Sub Admin with a subset of Sam's permissions.
        sub2_res = client.post(
            "/api/subadmins",
            headers={"X-CSRF-Token": csrf_sam},
            json={
                "full_name": "Junior Sub",
                "employee_id": "SUB-002",
                "email": "junior@alpha.example.com",
                "permissions": ["employee.view"],
            },
        )
        assert sub2_res.status_code == 201

        # Sam CANNOT delegate permissions Sam does not hold (e.g., reports.export).
        escalated_sub = client.post(
            "/api/subadmins",
            headers={"X-CSRF-Token": csrf_sam},
            json={
                "full_name": "Escalated Sub",
                "employee_id": "SUB-003",
                "email": "esc@alpha.example.com",
                "permissions": ["employee.view", "reports.export"],
            },
        )
        assert escalated_sub.status_code == 403

        # Sam CANNOT modify Sam's own permissions.
        self_perm = client.put(
            f"/api/subadmins/{sub_id}/permissions",
            headers={"X-CSRF-Token": csrf_sam},
            json={"permissions": ["employee.view"]},
        )
        assert self_perm.status_code == 403

        # Sam CANNOT modify Organization Admin.
        mod_admin = client.patch(
            f"/api/users/{admin_a_id}",
            headers={"X-CSRF-Token": csrf_sam},
            json={"full_name": "Hacked Admin"},
        )
        assert mod_admin.status_code == 403

        # Log in as Employee Eva and verify administrative endpoints are blocked.
        csrf_eva = _login_org_user(client, "ALPHA", "eva@alpha.example.com", "EmpPass!2026")
        assert client.get("/api/users").status_code == 403
        assert client.get("/api/subadmins").status_code == 403
        assert client.get("/api/departments").status_code == 403
        assert client.get("/api/organization").status_code == 403

        # Eva can update only permitted self-profile fields.
        me_patch = client.patch(
            "/api/users/me",
            headers={"X-CSRF-Token": csrf_eva},
            json={"full_name": "Eva Updated", "designation": "Senior Engineer"},
        )
        assert me_patch.status_code == 200
        assert me_patch.json()["full_name"] == "Eva Updated"
        assert me_patch.json()["role"] == "EMPLOYEE"

        # Org Admin deactivates Eva and all Eva's sessions are revoked.
        csrf_a = _login_org_user(client, "ALPHA", "admin@alpha.example.com", "AdminPass!2026")
        deact = client.patch(
            f"/api/users/{emp_id}/status",
            headers={"X-CSRF-Token": csrf_a},
            json={"status": "DEACTIVATED"},
        )
        assert deact.status_code == 200
        assert deact.json()["status"] == "DEACTIVATED"

        db_check = session_local()
        active_eva_sessions = db_check.scalars(
            select(UserSession).where(
                UserSession.user_id == __import__("uuid").UUID(emp_id),
                UserSession.revoked_at.is_(None),
            )
        ).all()
        assert active_eva_sessions == []
        db_check.close()
