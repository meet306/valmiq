"""Phase 3 tests for RBAC, granular permissions, and authorization dependencies."""

from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import Depends, HTTPException
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.core.dependencies import require_permission, require_role
from app.core.rate_limit import rate_limiter
from app.core.security import hash_password
from app.main import create_app
from app.models import (
    Organization,
    OrganizationStatus,
    Permission,
    Role,
    User,
    UserPermission,
    UserRole,
    UserStatus,
)
from app.permissions.rbac import (
    ALL_PERMISSION_NAMES,
    can_actor_create_role,
    seed_permissions,
    validate_permission_delegation,
)

BACKEND_DIR = Path(__file__).resolve().parents[1]


@pytest.fixture()
def rbac_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase3_test.db"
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
    db.close()

    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test"
    )
    monkeypatch.setenv(
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase3_at_least_32_chars"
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

    @app.get("/api/test/admin-only")
    def admin_only(_user: User = Depends(require_role(UserRole.ORGANIZATION_ADMIN))):
        return {"ok": True}

    @app.get("/api/test/emp-create")
    def emp_create(_user: User = Depends(require_permission("employee.create"))):
        return {"ok": True}

    @app.get("/api/test/emp-any")
    def emp_any(
        _user: User = Depends(
            require_permission("employee.view", "reports.view", require_all=False)
        )
    ):
        return {"ok": True}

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


def _create_org_and_users(session_local):
    db = session_local()
    org_a = Organization(
        name="Org Alpha",
        organization_code="ALPHA",
        official_email="admin@alpha.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_b = Organization(
        name="Org Beta",
        organization_code="BETA",
        official_email="admin@beta.test",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add_all([org_a, org_b])
    db.flush()

    pw = hash_password("StrongPass!2026")
    org_admin = User(
        organization_id=org_a.id,
        full_name="Alpha Admin",
        email="orgadmin@alpha.test",
        employee_id="ADM-01",
        password_hash=pw,
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    sub_admin = User(
        organization_id=org_a.id,
        full_name="Sub Admin",
        email="subadmin@alpha.test",
        employee_id="SUB-01",
        password_hash=pw,
        role=UserRole.SUB_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    employee = User(
        organization_id=org_a.id,
        full_name="Regular Employee",
        email="emp@alpha.test",
        employee_id="EMP-01",
        password_hash=pw,
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    other_sub = User(
        organization_id=org_b.id,
        full_name="Beta Sub Admin",
        email="sub@beta.test",
        employee_id="SUB-01",
        password_hash=pw,
        role=UserRole.SUB_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    superadmin = User(
        organization_id=None,
        full_name="Platform Superadmin",
        email="root@velmiq.local",
        employee_id="velmiq_root",
        password_hash=pw,
        role=UserRole.SUPERADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    db.add_all([org_admin, sub_admin, employee, other_sub, superadmin])
    db.flush()

    perms = {
        p.permission_name: p
        for p in db.scalars(select(Permission)).all()
    }
    for name in ("employee.view", "employee.create", "subadmin.create"):
        db.add(
            UserPermission(
                user_id=sub_admin.id,
                permission_id=perms[name].id,
                granted_by=org_admin.id,
            )
        )
    db.commit()
    ids = {
        "org_a": org_a.id,
        "org_b": org_b.id,
        "org_admin": org_admin.id,
        "sub_admin": sub_admin.id,
        "employee": employee.id,
        "other_sub": other_sub.id,
    }
    db.close()
    return ids


def test_permission_seeding_and_migration(tmp_path: Path) -> None:
    alembic_cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    db_file = tmp_path / "alembic_perms.db"
    alembic_cfg.set_main_option("sqlalchemy.url", f"sqlite:///{db_file}")

    command.upgrade(alembic_cfg, "head")
    engine = create_engine(f"sqlite:///{db_file}")
    session_local = sessionmaker(bind=engine)
    db = session_local()
    seeded_names = set(db.scalars(select(Permission.permission_name)).all())
    assert seeded_names == ALL_PERMISSION_NAMES
    # Idempotency check: second seed adds 0 rows.
    assert seed_permissions(db) == 0
    db.close()
    engine.dispose()


def test_role_and_permission_dependencies_on_routes(rbac_env) -> None:
    app, session_local = rbac_env
    _create_org_and_users(session_local)

    with TestClient(app) as client:
        # 1. Organization Admin passes role and permission checks and sees full catalog.
        r = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ALPHA",
                "identifier": "orgadmin@alpha.test",
                "password": "StrongPass!2026",
            },
        )
        assert r.status_code == 200
        assert client.get("/api/test/admin-only").status_code == 200
        assert client.get("/api/test/emp-create").status_code == 200
        cat = client.get("/api/permissions")
        assert cat.status_code == 200
        assert len(cat.json()["groups"]) == 7
        assert set(cat.json()["assignable_permissions"]) == ALL_PERMISSION_NAMES

        # 2. Sub Admin passes granted permissions, fails role-only and ungranted permissions.
        r = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ALPHA",
                "identifier": "subadmin@alpha.test",
                "password": "StrongPass!2026",
            },
        )
        assert r.status_code == 200
        assert client.get("/api/test/admin-only").status_code == 403
        assert client.get("/api/test/emp-create").status_code == 200
        assert client.get("/api/test/emp-any").status_code == 200

        sub_cat = client.get("/api/permissions")
        assert sub_cat.status_code == 200
        assert set(sub_cat.json()["assignable_permissions"]) == {
            "employee.view",
            "employee.create",
            "subadmin.create",
        }

        # 3. Employee fails admin role, permission checks, and permission catalog.
        r = client.post(
            "/api/auth/login",
            json={
                "organization_code": "ALPHA",
                "identifier": "emp@alpha.test",
                "password": "StrongPass!2026",
            },
        )
        assert r.status_code == 200
        assert client.get("/api/test/admin-only").status_code == 403
        assert client.get("/api/test/emp-create").status_code == 403
        assert client.get("/api/permissions").status_code == 403
        assert client.get("/api/permissions/me").json()["permissions"] == []

        # 4. Superadmin does not bypass org-scoped permission checks.
        r = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "StrongPass!2026"},
        )
        assert r.status_code == 200
        assert client.get("/api/test/emp-create").status_code == 403


def test_anti_escalation_and_delegation_rules(rbac_env) -> None:
    _, session_local = rbac_env
    ids = _create_org_and_users(session_local)
    db = session_local()

    org_admin = db.scalar(select(User).where(User.id == ids["org_admin"]))
    sub_admin = db.scalar(select(User).where(User.id == ids["sub_admin"]))
    employee = db.scalar(select(User).where(User.id == ids["employee"]))
    other_sub = db.scalar(select(User).where(User.id == ids["other_sub"]))

    # Role creation authority.
    assert can_actor_create_role(db, org_admin, UserRole.EMPLOYEE.value) is True
    assert can_actor_create_role(db, org_admin, UserRole.SUB_ADMIN.value) is True
    assert can_actor_create_role(db, org_admin, UserRole.ORGANIZATION_ADMIN.value) is False
    assert can_actor_create_role(db, org_admin, UserRole.SUPERADMIN.value) is False

    assert can_actor_create_role(db, sub_admin, UserRole.EMPLOYEE.value) is True
    assert can_actor_create_role(db, sub_admin, UserRole.SUB_ADMIN.value) is True
    assert can_actor_create_role(db, sub_admin, UserRole.ORGANIZATION_ADMIN.value) is False
    assert can_actor_create_role(db, employee, UserRole.EMPLOYEE.value) is False

    # Organization Admin can delegate any valid permission to a Sub Admin in same org.
    assigned = validate_permission_delegation(
        db, org_admin, ["reports.view", "department.view"], target_user=sub_admin
    )
    assert {p.permission_name for p in assigned} == {"reports.view", "department.view"}

    # Sub Admin cannot grant permissions they do not possess.
    with pytest.raises(HTTPException) as exc_info:
        validate_permission_delegation(
            db, sub_admin, ["employee.view", "reports.export"]
        )
    assert exc_info.value.status_code == 403

    # Sub Admin cannot modify their own permissions.
    with pytest.raises(HTTPException) as self_exc:
        validate_permission_delegation(
            db, sub_admin, ["employee.view"], target_user=sub_admin
        )
    assert self_exc.value.status_code == 403

    # Cannot assign permissions across organizations (IDOR protection).
    with pytest.raises(HTTPException) as cross_exc:
        validate_permission_delegation(
            db, org_admin, ["employee.view"], target_user=other_sub
        )
    assert cross_exc.value.status_code == 404

    # Cannot assign granular permissions to an Employee.
    with pytest.raises(HTTPException) as role_exc:
        validate_permission_delegation(
            db, org_admin, ["employee.view"], target_user=employee
        )
    assert role_exc.value.status_code == 400

    # Unknown permissions are rejected.
    with pytest.raises(HTTPException) as unknown_exc:
        validate_permission_delegation(
            db, org_admin, ["superadmin.override"], target_user=sub_admin
        )
    assert unknown_exc.value.status_code == 400

    db.close()
