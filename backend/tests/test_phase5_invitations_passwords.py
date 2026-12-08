"""Phase 5 tests for SMTP emails, invitations, account activation, and password reset."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import parse_qs, urlparse
import uuid

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from app.core.config import Settings, get_settings
from app.core.database import Base, get_db
from app.core.rate_limit import rate_limiter
from app.main import create_app
from app.models import (
    DeliveryStatus,
    InvitationToken,
    Organization,
    OrganizationStatus,
    PasswordResetToken,
    Role,
    User,
    UserRole,
    UserSession,
    UserStatus,
)
from app.permissions.rbac import seed_permissions
from app.services import email_service
from app.services.superadmin_service import initialize_superadmin


def _settings() -> Settings:
    return Settings(
        ENVIRONMENT="development",
        APP_NAME="Velmiq",
        DATABASE_URL="postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        APP_SECRET_KEY="test_secret_key_for_velmiq_phase5_at_least_32_chars",
        FRONTEND_URL="http://localhost:5173",
        BACKEND_URL="http://localhost:8000",
        SUPERADMIN_USERNAME="velmiq_root",
        SUPERADMIN_EMAIL="root@velmiq.local",
        SUPERADMIN_PASSWORD="RootPassword!2026",
        SMTP_HOST="smtp.example.com",
        SMTP_PORT=587,
        SMTP_FROM_EMAIL="noreply@velmiq.example.com",
    )


@pytest.fixture()
def phase5_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase5_test.db"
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
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase5_at_least_32_chars"
    )
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")
    monkeypatch.setenv("BACKEND_URL", "http://localhost:8000")
    monkeypatch.setenv("SUPERADMIN_USERNAME", "velmiq_root")
    monkeypatch.setenv("SUPERADMIN_EMAIL", "root@velmiq.local")
    monkeypatch.setenv("SUPERADMIN_PASSWORD", "RootPassword!2026")
    monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
    monkeypatch.setenv("SMTP_FROM_EMAIL", "noreply@velmiq.example.com")

    sent_emails: list[dict] = []
    smtp_should_fail = {"flag": False}

    def fake_send_smtp_email(
        settings: Settings,
        *,
        to_email: str,
        subject: str,
        text_body: str,
        html_body: str,
    ) -> None:
        if smtp_should_fail["flag"]:
            raise RuntimeError("Simulated SMTP connection timeout")
        sent_emails.append(
            {
                "to": to_email,
                "subject": subject,
                "text": text_body,
                "html": html_body,
            }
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

    yield app, session_local, sent_emails, smtp_should_fail

    engine.dispose()
    get_settings.cache_clear()
    rate_limiter.reset()


def _extract_token_from_email(text_body: str) -> str:
    for word in text_body.split():
        if "token=" in word:
            parsed = urlparse(word.strip())
            return parse_qs(parsed.query)["token"][0]
    raise AssertionError("No token= URL found in email body")


def test_full_invitation_activation_and_reuse_prevention(phase5_env) -> None:
    app, session_local, sent_emails, _ = phase5_env

    with TestClient(app) as client:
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
                "name": "Horizon Learning",
                "organization_code": "HORIZON",
                "official_email": "hello@horizon.example.com",
                "admin_full_name": "Nina Admin",
                "admin_email": "nina@horizon.example.com",
                "admin_employee_id": "ADM-10",
            },
        )
        assert org_res.status_code == 201
        assert org_res.json()["invitation_delivery_status"] == "SENT"
        assert len(sent_emails) == 1

        email_msg = sent_emails[0]
        assert email_msg["to"] == "nina@horizon.example.com"
        assert "Horizon Learning" in email_msg["text"]
        assert "password:" not in email_msg["text"].lower()
        raw_token = _extract_token_from_email(email_msg["text"])

        # Verify invitation endpoint returns metadata.
        verify_res = client.get(f"/api/auth/invitation/verify?token={raw_token}")
        assert verify_res.status_code == 200
        assert verify_res.json()["email"] == "nina@horizon.example.com"
        assert verify_res.json()["organization_name"] == "Horizon Learning"

        # Weak password rejected.
        weak_res = client.post(
            "/api/auth/accept-invitation",
            json={
                "token": raw_token,
                "new_password": "weak",
                "confirm_password": "weak",
            },
        )
        assert weak_res.status_code == 422

        # Accept invitation and activate account.
        accept_res = client.post(
            "/api/auth/accept-invitation",
            json={
                "token": raw_token,
                "new_password": "NinaStrongPass!2026",
                "confirm_password": "NinaStrongPass!2026",
            },
        )
        assert accept_res.status_code == 200

        # Reusing the same invitation token must fail.
        reuse_res = client.post(
            "/api/auth/accept-invitation",
            json={
                "token": raw_token,
                "new_password": "AnotherPass!2026",
                "confirm_password": "AnotherPass!2026",
            },
        )
        assert reuse_res.status_code == 400

        # Activated Organization Admin can now sign in.
        login_res = client.post(
            "/api/auth/login",
            json={
                "organization_code": "HORIZON",
                "identifier": "nina@horizon.example.com",
                "password": "NinaStrongPass!2026",
            },
        )
        assert login_res.status_code == 200
        assert login_res.json()["role"] == "ORGANIZATION_ADMIN"


def test_smtp_failure_keeps_pending_state_and_resend_works(phase5_env) -> None:
    app, session_local, sent_emails, smtp_should_fail = phase5_env

    with TestClient(app) as client:
        sa_csrf = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        ).json()["csrf_token"]

        # Simulate SMTP outage during org + admin creation.
        smtp_should_fail["flag"] = True
        org_res = client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "name": "Nimbus Corp",
                "organization_code": "NIMBUS",
                "official_email": "contact@nimbus.example.com",
                "admin_full_name": "Omar Admin",
                "admin_email": "omar@nimbus.example.com",
                "admin_employee_id": "ADM-20",
            },
        )
        assert org_res.status_code == 201
        assert org_res.json()["invitation_delivery_status"] == DeliveryStatus.FAILED.value
        first_inv_id = org_res.json()["invitation_id"]

        db = session_local()
        inv1 = db.scalar(
            select(InvitationToken).where(
                InvitationToken.id == uuid.UUID(first_inv_id)
            )
        )
        assert inv1.delivery_error is not None
        # Force expiration on inv1 to also verify expired token rejection.
        inv1.expires_at = datetime.now(timezone.utc) - timedelta(hours=1)
        db.commit()
        db.close()

        # Restore SMTP and resend invitation.
        smtp_should_fail["flag"] = False
        resend_res = client.post(
            f"/api/invitations/{first_inv_id}/resend",
            headers={"X-CSRF-Token": sa_csrf},
        )
        assert resend_res.status_code == 200
        assert resend_res.json()["delivery_status"] == DeliveryStatus.SENT.value
        assert len(sent_emails) == 1
        new_token = _extract_token_from_email(sent_emails[0]["text"])

        # Accept using the resent token succeeds.
        acc = client.post(
            "/api/auth/accept-invitation",
            json={
                "token": new_token,
                "new_password": "OmarStrongPass!2026",
                "confirm_password": "OmarStrongPass!2026",
            },
        )
        assert acc.status_code == 200

        # Resending an already-activated user's invitation fails cleanly.
        resend_after = client.post(
            f"/api/invitations/{resend_res.json()['invitation_id']}/resend",
            headers={"X-CSRF-Token": sa_csrf},
        )
        assert resend_after.status_code == 400


def test_expired_invitation_rejected(phase5_env) -> None:
    app, session_local, sent_emails, _ = phase5_env

    with TestClient(app) as client:
        sa_csrf = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        ).json()["csrf_token"]

        org_res = client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "name": "Expired Co",
                "organization_code": "EXPIRED",
                "official_email": "info@expired.example.com",
                "admin_full_name": "Eli Admin",
                "admin_email": "eli@expired.example.com",
                "admin_employee_id": "ADM-30",
            },
        )
        inv_id = org_res.json()["invitation_id"]
        raw_token = _extract_token_from_email(sent_emails[0]["text"])

        db = session_local()
        inv = db.scalar(
            select(InvitationToken).where(InvitationToken.id == uuid.UUID(inv_id))
        )
        inv.expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)
        db.commit()
        db.close()

        assert client.get(f"/api/auth/invitation/verify?token={raw_token}").status_code == 400
        assert (
            client.post(
                "/api/auth/accept-invitation",
                json={
                    "token": raw_token,
                    "new_password": "EliStrongPass!2026",
                    "confirm_password": "EliStrongPass!2026",
                },
            ).status_code
            == 400
        )


def test_forgot_password_reset_and_change_password(phase5_env) -> None:
    app, session_local, sent_emails, _ = phase5_env

    # Create active org + active employee via invitation flow.
    with TestClient(app) as client:
        sa_csrf = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        ).json()["csrf_token"]

        client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "name": "Vertex Labs",
                "organization_code": "VERTEX",
                "official_email": "ops@vertex.example.com",
                "admin_full_name": "Vera Admin",
                "admin_email": "vera@vertex.example.com",
                "admin_employee_id": "ADM-40",
            },
        )
        inv_token = _extract_token_from_email(sent_emails[-1]["text"])
        client.post(
            "/api/auth/accept-invitation",
            json={
                "token": inv_token,
                "new_password": "InitialPass!2026",
                "confirm_password": "InitialPass!2026",
            },
        )

        # Sign in so there is an active session that must be revoked upon reset.
        login_res = client.post(
            "/api/auth/login",
            json={
                "organization_code": "VERTEX",
                "identifier": "vera@vertex.example.com",
                "password": "InitialPass!2026",
            },
        )
        assert login_res.status_code == 200
        assert client.get("/api/auth/me").status_code == 200

        # Unknown email returns same generic 200 without sending email.
        before_count = len(sent_emails)
        unknown_fp = client.post(
            "/api/auth/forgot-password",
            json={"email": "doesnotexist@vertex.example.com"},
        )
        assert unknown_fp.status_code == 200
        assert len(sent_emails) == before_count

        # Existing email returns same generic 200 and sends reset email.
        known_fp = client.post(
            "/api/auth/forgot-password",
            json={
                "email": "vera@vertex.example.com",
                "organization_code": "VERTEX",
            },
        )
        assert known_fp.status_code == 200
        assert known_fp.json()["message"] == unknown_fp.json()["message"]
        assert len(sent_emails) == before_count + 1

        reset_token = _extract_token_from_email(sent_emails[-1]["text"])
        assert (
            client.get(f"/api/auth/reset-password/verify?token={reset_token}").status_code
            == 200
        )

        reset_res = client.post(
            "/api/auth/reset-password",
            json={
                "token": reset_token,
                "new_password": "ResetStrongPass!2026",
                "confirm_password": "ResetStrongPass!2026",
            },
        )
        assert reset_res.status_code == 200
        # Confirmation email was sent.
        assert "changed" in sent_emails[-1]["subject"].lower()

        # Existing session must have been revoked by password reset.
        assert client.get("/api/auth/me").status_code == 401

        # Reset token cannot be reused.
        assert (
            client.post(
                "/api/auth/reset-password",
                json={
                    "token": reset_token,
                    "new_password": "ResetAgain!2026",
                    "confirm_password": "ResetAgain!2026",
                },
            ).status_code
            == 400
        )

        # Old password no longer works; new password works.
        assert (
            client.post(
                "/api/auth/login",
                json={
                    "organization_code": "VERTEX",
                    "identifier": "vera@vertex.example.com",
                    "password": "InitialPass!2026",
                },
            ).status_code
            == 401
        )
        new_login = client.post(
            "/api/auth/login",
            json={
                "organization_code": "VERTEX",
                "identifier": "vera@vertex.example.com",
                "password": "ResetStrongPass!2026",
            },
        )
        assert new_login.status_code == 200
        csrf = new_login.json()["csrf_token"]

        # Authenticated change-password validates current password and updates hash.
        bad_cp = client.post(
            "/api/auth/change-password",
            headers={"X-CSRF-Token": csrf},
            json={
                "current_password": "WrongCurrent!1",
                "new_password": "FinalStrongPass!2026",
                "confirm_password": "FinalStrongPass!2026",
            },
        )
        assert bad_cp.status_code == 400

        ok_cp = client.post(
            "/api/auth/change-password",
            headers={"X-CSRF-Token": csrf},
            json={
                "current_password": "ResetStrongPass!2026",
                "new_password": "FinalStrongPass!2026",
                "confirm_password": "FinalStrongPass!2026",
            },
        )
        assert ok_cp.status_code == 200
        assert "changed" in sent_emails[-1]["subject"].lower()


def test_https_email_providers_brevo_and_resend(monkeypatch: pytest.MonkeyPatch) -> None:
    captured = []

    class _FakeResp:
        status = 201

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    def fake_urlopen(req, timeout=15):
        captured.append((req.full_url, dict(req.header_items())))
        return _FakeResp()

    monkeypatch.setattr(email_service.urllib.request, "urlopen", fake_urlopen)

    brevo_cfg = _settings().model_copy(update={"BREVO_API_KEY": "xkeysib-demo"})
    email_service.send_smtp_email(
        brevo_cfg,
        to_email="user@example.com",
        subject="Brevo Test",
        text_body="Hi",
        html_body="<p>Hi</p>",
    )
    assert captured[-1][0] == "https://api.brevo.com/v3/smtp/email"

    resend_cfg = _settings().model_copy(update={"RESEND_API_KEY": "re_demo"})
    email_service.send_smtp_email(
        resend_cfg,
        to_email="user@example.com",
        subject="Resend Test",
        text_body="Hi",
        html_body="<p>Hi</p>",
    )
    assert captured[-1][0] == "https://api.resend.com/emails"
