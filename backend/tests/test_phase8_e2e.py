"""Phase 8 end-to-end integration test covering the complete Velmiq Phase 1 lifecycle."""

from pathlib import Path
from urllib.parse import parse_qs, urlparse

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.core.rate_limit import rate_limiter
from app.main import create_app
from app.models import Role, UserRole
from app.permissions.rbac import seed_permissions
from app.services import email_service
from app.services.superadmin_service import initialize_superadmin


def _settings() -> Settings:
    return Settings(
        ENVIRONMENT="development",
        APP_NAME="Velmiq",
        DATABASE_URL="postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        APP_SECRET_KEY="test_secret_key_for_velmiq_phase8_at_least_32_chars",
        FRONTEND_URL="http://localhost:5173",
        BACKEND_URL="http://localhost:8000",
        SUPERADMIN_USERNAME="velmiq_root",
        SUPERADMIN_EMAIL="root@velmiq.local",
        SUPERADMIN_PASSWORD="RootPassword!2026",
        SMTP_HOST="smtp.example.com",
        SMTP_PORT=587,
        SMTP_FROM_EMAIL="noreply@velmiq.example.com",
    )


def _extract_token(text_body: str) -> str:
    for part in text_body.split():
        if "token=" in part:
            return parse_qs(urlparse(part.strip()).query)["token"][0]
    raise AssertionError("No token found in email body")


@pytest.fixture()
def e2e_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase8_e2e.db"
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
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase8_at_least_32_chars"
    )
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")
    monkeypatch.setenv("BACKEND_URL", "http://localhost:8000")
    monkeypatch.setenv("SUPERADMIN_USERNAME", "velmiq_root")
    monkeypatch.setenv("SUPERADMIN_EMAIL", "root@velmiq.local")
    monkeypatch.setenv("SUPERADMIN_PASSWORD", "RootPassword!2026")
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setenv("SMTP_FROM_EMAIL", "noreply@velmiq.example.com")

    sent_emails: list[dict] = []

    def fake_send_smtp_email(
        settings: Settings, *, to_email: str, subject: str, text_body: str, html_body: str
    ) -> None:
        sent_emails.append(
            {"to": to_email, "subject": subject, "text": text_body, "html": html_body}
        )

    monkeypatch.setattr(email_service, "send_smtp_email", fake_send_smtp_email)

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

    yield app, sent_emails

    engine.dispose()
    get_settings.cache_clear()
    rate_limiter.reset()


def test_complete_end_to_end_multi_tenant_onboarding_and_rbac_flow(e2e_env) -> None:
    app, sent_emails = e2e_env

    with TestClient(app) as client:
        # 1. Superadmin logs in and creates an organization + Organization Admin.
        sa_login = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        )
        assert sa_login.status_code == 200
        sa_csrf = sa_login.json()["csrf_token"]

        org_res = client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "name": "Orion Systems",
                "organization_code": "ORION",
                "official_email": "contact@orion.example.com",
                "admin_full_name": "Olivia Admin",
                "admin_email": "olivia@orion.example.com",
                "admin_employee_id": "ADM-01",
            },
        )
        assert org_res.status_code == 201
        org_admin_token = _extract_token(sent_emails[-1]["text"])
        assert client.post("/api/auth/logout", headers={"X-CSRF-Token": sa_csrf}).status_code == 200

        # 2. Organization Admin activates account via invitation link and logs in.
        assert (
            client.post(
                "/api/auth/accept-invitation",
                json={
                    "token": org_admin_token,
                    "new_password": "OliviaStrongPass!2026",
                    "confirm_password": "OliviaStrongPass!2026",
                },
            ).status_code
            == 200
        )
        oa_login = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ORION",
                "identifier": "olivia@orion.example.com",
                "password": "OliviaStrongPass!2026",
            },
        )
        assert oa_login.status_code == 200
        oa_csrf = oa_login.json()["csrf_token"]

        # 3. Organization Admin creates Department, Employee, and delegated Sub Admin.
        dept_res = client.post(
            "/api/departments",
            headers={"X-CSRF-Token": oa_csrf},
            json={"name": "AI Engineering", "description": "Applied AI"},
        )
        assert dept_res.status_code == 201
        dept_id = dept_res.json()["id"]

        emp_res = client.post(
            "/api/users",
            headers={"X-CSRF-Token": oa_csrf},
            json={
                "full_name": "Ethan Learner",
                "employee_id": "EMP-01",
                "email": "ethan@orion.example.com",
                "department_id": dept_id,
                "designation": "ML Engineer",
            },
        )
        assert emp_res.status_code == 201
        emp_token = _extract_token(sent_emails[-1]["text"])

        sub_res = client.post(
            "/api/subadmins",
            headers={"X-CSRF-Token": oa_csrf},
            json={
                "full_name": "Sophia SubAdmin",
                "employee_id": "SUB-01",
                "email": "sophia@orion.example.com",
                "department_id": dept_id,
                "permissions": ["employee.view", "employee.create"],
            },
        )
        assert sub_res.status_code == 201
        sub_token = _extract_token(sent_emails[-1]["text"])

        # 4. Sub Admin activates account, logs in, and creates another employee.
        assert (
            client.post(
                "/api/auth/accept-invitation",
                json={
                    "token": sub_token,
                    "new_password": "SophiaStrongPass!2026",
                    "confirm_password": "SophiaStrongPass!2026",
                },
            ).status_code
            == 200
        )
        sub_login = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ORION",
                "identifier": "SUB-01",
                "password": "SophiaStrongPass!2026",
            },
        )
        assert sub_login.status_code == 200
        sub_csrf = sub_login.json()["csrf_token"]

        emp2_res = client.post(
            "/api/users",
            headers={"X-CSRF-Token": sub_csrf},
            json={
                "full_name": "Maya Learner",
                "employee_id": "EMP-02",
                "email": "maya@orion.example.com",
                "department_id": dept_id,
            },
        )
        assert emp2_res.status_code == 201
        # Sub Admin cannot create another Sub Admin without subadmin.create permission.
        assert (
            client.post(
                "/api/subadmins",
                headers={"X-CSRF-Token": sub_csrf},
                json={
                    "full_name": "Blocked Sub",
                    "employee_id": "SUB-02",
                    "email": "blocked@orion.example.com",
                    "permissions": ["employee.view"],
                },
            ).status_code
            == 403
        )

        # 5. Employee activates account, logs in, verifies isolation, and resets password.
        assert (
            client.post(
                "/api/auth/accept-invitation",
                json={
                    "token": emp_token,
                    "new_password": "EthanStrongPass!2026",
                    "confirm_password": "EthanStrongPass!2026",
                },
            ).status_code
            == 200
        )
        emp_login = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ORION",
                "identifier": "ethan@orion.example.com",
                "password": "EthanStrongPass!2026",
            },
        )
        assert emp_login.status_code == 200
        assert client.get("/api/users").status_code == 403
        assert client.get("/api/organization/dashboard").status_code == 403
        assert client.get("/api/users/me").status_code == 200

        # Password reset invalidates Ethan's active session.
        assert (
            client.post(
                "/api/auth/forgot-password",
                json={"email": "ethan@orion.example.com", "organization_code": "ORION"},
            ).status_code
            == 200
        )
        reset_token = _extract_token(sent_emails[-1]["text"])
        assert (
            client.post(
                "/api/auth/reset-password",
                json={
                    "token": reset_token,
                    "new_password": "EthanResetPass!2026",
                    "confirm_password": "EthanResetPass!2026",
                },
            ).status_code
            == 200
        )
        assert client.get("/api/auth/me").status_code == 401

        # 6. Organization Admin views org dashboard & audit logs, then logs out.
        oa_relogin = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ORION",
                "identifier": "olivia@orion.example.com",
                "password": "OliviaStrongPass!2026",
            },
        )
        assert oa_relogin.status_code == 200
        oa_csrf = oa_relogin.json()["csrf_token"]

        dash = client.get("/api/organization/dashboard")
        assert dash.status_code == 200
        assert dash.json()["total_employees"] == 2
        assert dash.json()["total_subadmins"] == 1
        assert dash.json()["total_departments"] == 1

        logs = client.get("/api/audit-logs")
        assert logs.status_code == 200
        actions = {item["action"] for item in logs.json()["items"]}
        assert {
            "ORGANIZATION_CREATED",
            "DEPARTMENT_CREATED",
            "EMPLOYEE_CREATED",
            "SUBADMIN_CREATED",
            "INVITATION_ACCEPTED",
            "PASSWORD_RESET_COMPLETED",
        }.issubset(actions)

        assert (
            client.post("/api/auth/logout", headers={"X-CSRF-Token": oa_csrf}).status_code
            == 200
        )
        assert client.get("/api/auth/me").status_code == 401
