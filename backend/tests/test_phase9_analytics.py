"""Tests for Organization Intelligence, Employee Analytics, Activity Tracking, and Privacy."""

from datetime import datetime, timedelta, timezone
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
    EmployeeSkillSnapshot,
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
from app.services.learning_service import COMPETENCIES
from app.services.superadmin_service import initialize_superadmin

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _settings() -> Settings:
    return Settings(
        ENVIRONMENT="development",
        APP_NAME="Velmiq",
        DATABASE_URL="postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        APP_SECRET_KEY="test_secret_key_for_velmiq_phase9_at_least_32_chars",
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
def analytics_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase9_analytics.db"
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
        name="Alpha Intelligence",
        organization_code="ALPHA",
        official_email="ops@alpha.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_b = Organization(
        name="Beta Intelligence",
        organization_code="BETA",
        official_email="ops@beta.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add_all([org_a, org_b])
    db.flush()

    dept_eng = Department(organization_id=org_a.id, name="Engineering")
    dept_hr = Department(organization_id=org_a.id, name="People Ops")
    db.add_all([dept_eng, dept_hr])
    db.flush()

    pw = hash_password("AnalyticsPass!2026")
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
    sub_reports_only = User(
        organization_id=org_a.id,
        full_name="Sub Exec",
        email="subexec@alpha.example.com",
        employee_id="SUB-EX",
        password_hash=pw,
        role=UserRole.SUB_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    sub_full = User(
        organization_id=org_a.id,
        full_name="Sub Team Lead",
        email="subteam@alpha.example.com",
        employee_id="SUB-TM",
        password_hash=pw,
        role=UserRole.SUB_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    emp1 = User(
        organization_id=org_a.id,
        full_name="Alice Assessed",
        email="alice@alpha.example.com",
        employee_id="EMP-1",
        department_id=dept_eng.id,
        designation="ML Engineer",
        password_hash=pw,
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    emp2 = User(
        organization_id=org_a.id,
        full_name="Bob Unassessed",
        email="bob@alpha.example.com",
        employee_id="EMP-2",
        department_id=dept_hr.id,
        designation="HR Specialist",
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
    db.add_all([admin_a, sub_reports_only, sub_full, emp1, emp2, admin_b])
    db.flush()

    perms = {p.permission_name: p for p in db.scalars(select(Permission)).all()}
    for pname in ("reports.view", "reports.executive"):
        db.add(
            UserPermission(
                user_id=sub_reports_only.id,
                permission_id=perms[pname].id,
                granted_by=admin_a.id,
            )
        )
    for pname in ("reports.view", "reports.export", "employee.view"):
        db.add(
            UserPermission(
                user_id=sub_full.id,
                permission_id=perms[pname].id,
                granted_by=admin_a.id,
            )
        )

    db.commit()
    ids = {
        "org_a": str(org_a.id),
        "dept_eng": str(dept_eng.id),
        "dept_hr": str(dept_hr.id),
        "emp1": str(emp1.id),
        "emp2": str(emp2.id),
    }
    db.close()

    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test"
    )
    monkeypatch.setenv(
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase9_at_least_32_chars"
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


def _login(client: TestClient, org_code: str, email: str) -> str:
    res = client.post(
        "/api/auth/login",
        json={
            "organization_code": org_code,
            "identifier": email,
            "password": "AnalyticsPass!2026",
        },
    )
    assert res.status_code == 200
    return res.json()["csrf_token"]


def test_employee_analytics_unassessed_games_assessment_training_and_averages(
    analytics_env,
) -> None:
    app, session_local, ids = analytics_env

    with TestClient(app) as client:
        # 1. Emp1 starts unassessed; playing a game grants XP but NEVER invents Velmiq Score.
        csrf_emp1 = _login(client, "ALPHA", "alice@alpha.example.com")
        dash0 = client.get("/api/analytics/employee/me").json()
        assert dash0["assessment_status"] == "UNASSESSED"
        assert dash0["velmiq_score"] is None
        assert all(c["score"] is None for c in dash0["competencies"])

        game_res = client.post(
            "/api/learning/games/record",
            headers={"X-CSRF-Token": csrf_emp1},
            json={
                "game_key": "prompt_challenge",
                "game_title": "Prompt Precision Lab",
                "competency_key": "prompt_engineering",
                "correct_count": 4,
                "total_count": 5,
            },
        )
        assert game_res.status_code == 201

        dash_after_game = client.get("/api/analytics/employee/me").json()
        assert dash_after_game["assessment_status"] == "UNASSESSED"
        assert dash_after_game["velmiq_score"] is None
        assert dash_after_game["gamification"]["xp_total"] == 25
        assert dash_after_game["game_summary"]["average_accuracy"] == 80.0

        # 2. Admin creates an 8-competency assessment & a training module, and assigns to Alice.
        csrf_admin = _login(client, "ALPHA", "admin@alpha.example.com")
        questions = [
            {
                "competency_key": comp.key,
                "prompt_text": f"Question on {comp.label}?",
                "options": ["Option A", "Option B"],
                "correct_option_index": 0,
                "max_score": 10.0,
            }
            for comp in COMPETENCIES
        ]
        assess_res = client.post(
            "/api/learning/assessments",
            headers={"X-CSRF-Token": csrf_admin},
            json={
                "title": "Baseline AI Readiness",
                "description": "Covers all 8 competencies",
                "passing_score": 70.0,
                "questions": questions,
            },
        )
        assert assess_res.status_code == 201
        assessment_id = assess_res.json()["id"]

        mod_res = client.post(
            "/api/learning/modules",
            headers={"X-CSRF-Token": csrf_admin},
            json={
                "title": "Privacy & Guardrails Fundamentals",
                "competency_key": "privacy_security",
                "estimated_minutes": 25,
                "xp_reward": 60,
            },
        )
        assert mod_res.status_code == 201
        module_id = mod_res.json()["id"]

        assert (
            client.post(
                f"/api/learning/assessments/{assessment_id}/assign",
                headers={"X-CSRF-Token": csrf_admin},
                json={"user_ids": [ids["emp1"]]},
            ).status_code
            == 200
        )
        assert (
            client.post(
                f"/api/learning/modules/{module_id}/assign",
                headers={"X-CSRF-Token": csrf_admin},
                json={"user_ids": [ids["emp1"]]},
            ).status_code
            == 200
        )

        # 3. Alice takes the assessment: gets 6 of 8 correct (75.0%), misses privacy_security & ai_ethics_safety.
        csrf_emp1 = _login(client, "ALPHA", "alice@alpha.example.com")
        my_assess = client.get("/api/learning/my-assessments").json()
        assert len(my_assess) == 1
        q_list = my_assess[0]["questions"]

        start_res = client.post(
            f"/api/learning/assessments/{assessment_id}/start",
            headers={"X-CSRF-Token": csrf_emp1},
        )
        assert start_res.status_code == 201
        attempt_id = start_res.json()["attempt_id"]

        answers = []
        for q in q_list:
            wrong = q["competency_key"] in ("privacy_security", "ai_ethics_safety")
            answers.append(
                {
                    "question_id": q["id"],
                    "selected_option_index": 1 if wrong else 0,
                }
            )

        submit_res = client.post(
            f"/api/learning/attempts/{attempt_id}/submit",
            headers={"X-CSRF-Token": csrf_emp1},
            json={"answers": answers},
        )
        assert submit_res.status_code == 200
        assert submit_res.json()["total_score"] == 75.0

        # Alice completes the training module (backdate first snapshot slightly so pre/post training delta works).
        db = session_local()
        snap1 = db.scalar(select(EmployeeSkillSnapshot))
        snap1.recorded_at = datetime.now(timezone.utc) - timedelta(hours=2)
        db.commit()
        db.close()

        my_mods = client.get("/api/learning/my-modules").json()
        assert len(my_mods) == 1
        assert (
            client.post(
                f"/api/learning/my-modules/{my_mods[0]['assignment_id']}/complete",
                headers={"X-CSRF-Token": csrf_emp1},
            ).status_code
            == 200
        )

        # Alice retakes the assessment and gets all 8 correct (100% on retake -> cumulative 87.5%).
        start2 = client.post(
            f"/api/learning/assessments/{assessment_id}/start",
            headers={"X-CSRF-Token": csrf_emp1},
        )
        assert start2.json()["attempt_number"] == 2
        assert (
            client.post(
                f"/api/learning/attempts/{start2.json()['attempt_id']}/submit",
                headers={"X-CSRF-Token": csrf_emp1},
                json={
                    "answers": [
                        {"question_id": q["id"], "selected_option_index": 0}
                        for q in q_list
                    ]
                },
            ).status_code
            == 200
        )

        dash_final = client.get("/api/analytics/employee/me").json()
        assert dash_final["assessment_status"] == "ASSESSED"
        # 6 competencies at 100%, 2 competencies at 50% (0/10 then 10/10) -> average = (6*100 + 2*50)/8 = 87.5
        assert dash_final["velmiq_score"] == 87.5
        assert dash_final["score_improvement_delta"] == 12.5
        assert len(dash_final["assessment_history"]) == 2
        assert dash_final["module_progress"]["completed_count"] == 1
        assert any(
            act["activity_type"] == "ASSESSMENT_RETAKEN"
            for act in dash_final["recent_activities"]
        )

        # 4. Organization Admin analytics excludes Bob (unassessed) from average Velmiq Score!
        _login(client, "ALPHA", "admin@alpha.example.com")
        org_analytics = client.get("/api/analytics/organization").json()
        assert org_analytics["total_employees"] == 2
        assert org_analytics["assessed_employees"] == 1
        assert org_analytics["unassessed_employees"] == 1
        assert org_analytics["average_velmiq_score"] == 87.5
        assert org_analytics["training_effectiveness"]["status"] == "AVAILABLE"
        assert org_analytics["training_effectiveness"]["average_score_delta"] == 12.5

        # Department filter isolates Engineering vs People Ops.
        hr_analytics = client.get(
            f"/api/analytics/organization?department_id={ids['dept_hr']}"
        ).json()
        assert hr_analytics["total_employees"] == 1
        assert hr_analytics["unassessed_employees"] == 1
        assert hr_analytics["average_velmiq_score"] is None


def test_subadmin_permissions_executive_privacy_export_and_cross_tenant(
    analytics_env,
) -> None:
    app, session_local, ids = analytics_env

    with TestClient(app) as client:
        # 1. Employee cannot access org, executive, other employee, export, or platform analytics.
        _login(client, "ALPHA", "alice@alpha.example.com")
        assert client.get("/api/analytics/organization").status_code == 403
        assert client.get("/api/analytics/executive").status_code == 403
        assert client.get(f"/api/analytics/employees/{ids['emp2']}").status_code == 403
        assert client.get("/api/analytics/activity").status_code == 403
        assert client.get("/api/analytics/export").status_code == 403
        assert client.get("/api/analytics/platform").status_code == 403

        # 2. Sub Admin with reports.view + reports.executive (WITHOUT employee.view)
        # sees aggregate intelligence only; individual employee endpoints are blocked!
        _login(client, "ALPHA", "subexec@alpha.example.com")
        sub_org = client.get("/api/analytics/organization")
        assert sub_org.status_code == 200
        assert sub_org.json()["privacy_restricted"] is True
        assert sub_org.json()["employee_summaries"] == []
        assert sub_org.json()["leaderboard"] == []

        assert client.get(f"/api/analytics/employees/{ids['emp1']}").status_code == 403
        assert client.get("/api/analytics/activity").status_code == 403
        assert client.get("/api/analytics/export").status_code == 403

        # 3. Executive endpoint restricts individual PII even for Organization Admin.
        _login(client, "ALPHA", "admin@alpha.example.com")
        exec_res = client.get("/api/analytics/executive")
        assert exec_res.status_code == 200
        assert exec_res.json()["privacy_restricted"] is True
        assert exec_res.json()["employee_summaries"] == []
        assert exec_res.json()["leaderboard"] == []

        # Individual drill-down and CSV export succeed and write audit logs.
        emp_detail = client.get(f"/api/analytics/employees/{ids['emp1']}")
        assert emp_detail.status_code == 200
        assert emp_detail.json()["employee"]["email"] == "alice@alpha.example.com"

        csv_res = client.get("/api/analytics/export")
        assert csv_res.status_code == 200
        assert "text/csv" in csv_res.headers["content-type"]
        assert "Alice Assessed" in csv_res.text

        db = session_local()
        audit_actions = {row.action for row in db.scalars(select(AuditLog)).all()}
        assert {
            "EMPLOYEE_ANALYTICS_VIEWED",
            "ANALYTICS_REPORT_EXPORTED",
        }.issubset(audit_actions)
        db.close()

        # 4. Cross-tenant isolation: Beta Admin cannot access Alpha employee analytics or activity.
        _login(client, "BETA", "admin@beta.example.com")
        assert client.get(f"/api/analytics/employees/{ids['emp1']}").status_code == 404
        beta_act = client.get(f"/api/analytics/activity?user_id={ids['emp1']}")
        assert beta_act.status_code == 200
        assert beta_act.json()["total"] == 0

        # 5. Superadmin platform intelligence aggregates across organizations without PII.
        sa_login = client.post(
            "/api/auth/superadmin/login",
            json={"identifier": "velmiq_root", "password": "RootPassword!2026"},
        )
        assert sa_login.status_code == 200
        plat = client.get("/api/analytics/platform")
        assert plat.status_code == 200
        assert plat.json()["total_organizations"] == 2


def test_alembic_0004_postgresql_rls_sql_generation() -> None:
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
    assert "CREATE TABLE assessment_attempts" in result.stdout
    assert "CREATE TABLE employee_activities" in result.stdout
    assert "ALTER TABLE employee_activities ENABLE ROW LEVEL SECURITY;" in result.stdout
    assert "CREATE POLICY tenant_isolation_employee_activities ON employee_activities" in result.stdout


def test_curriculum_seeder_module_quiz_review_and_leaderboard(analytics_env) -> None:
    app, session_local, _ = analytics_env
    from app.services.seed_service import seed_demo_organization_and_activity

    db = session_local()
    summary = seed_demo_organization_and_activity(db)
    assert summary["organization_code"] == "APEX"
    assert summary["modules_added"] == 8
    assert summary["assessments_added"] == 8
    # Second run must be idempotent without duplicating records.
    second = seed_demo_organization_and_activity(db)
    assert second["modules_added"] == 0
    assert second["assessments_added"] == 0
    from app.models import TrainingModule

    first_mod_db = db.scalar(
        select(TrainingModule).where(
            TrainingModule.title == "Prompt Architecture & Structured Outputs"
        )
    )
    quiz_meta_by_qid = {q["id"]: q for q in first_mod_db.quiz_json}
    db.close()

    with TestClient(app) as client:
        # Fresh employee Dev Patel logs in via unified /api/auth/login (auto-detected org).
        login_res = client.post(
            "/api/auth/login",
            json={
                "identifier": "dev@apex-velmiq.local",
                "password": "VelmiqUser!2026",
            },
        )
        assert login_res.status_code == 200
        assert login_res.json()["organization"]["organization_code"] == "APEX"
        csrf = login_res.json()["csrf_token"]

        mods_res = client.get("/api/learning/my-modules")
        assert mods_res.status_code == 200
        mods = mods_res.json()
        assert len(mods) == 8
        first_mod = next(
            m for m in mods if m["title"] == "Prompt Architecture & Structured Outputs"
        )
        assert len(first_mod["lessons"]) == 3
        assert len(first_mod["quiz_questions"]) == 4
        assert "youtube-nocookie.com/embed/" in (first_mod["video_url"] or "")
        assert (first_mod["thumbnail_url"] or "").startswith("/media/photos/")

        # Complete individual video lesson and advance progress.
        lesson_id = first_mod["lessons"][0]["id"]
        l_res = client.post(
            f"/api/learning/my-modules/{first_mod['assignment_id']}/lessons/{lesson_id}/complete",
            headers={"X-CSRF-Token": csrf},
        )
        assert l_res.status_code == 200
        assert lesson_id in l_res.json()["completed_lesson_ids"]

        # Submit mixed typing + multi-select + scenario module quiz.
        q_answers = []
        for q in first_mod["quiz_questions"]:
            spec = quiz_meta_by_qid[q["id"]]
            q_type = spec.get("type", "mcq")
            if q_type == "typing":
                q_answers.append(
                    {
                        "question_id": q["id"],
                        "text_answer": spec["metadata"]["sample_answer"],
                    }
                )
            elif q_type == "multi_select":
                q_answers.append(
                    {
                        "question_id": q["id"],
                        "selected_indices": spec["metadata"]["correct_indices"],
                    }
                )
            else:
                q_answers.append(
                    {"question_id": q["id"], "selected_index": spec["correct_index"]}
                )

        quiz_res = client.post(
            f"/api/learning/my-modules/{first_mod['assignment_id']}/quiz",
            headers={"X-CSRF-Token": csrf},
            json={"answers": q_answers},
        )
        assert quiz_res.status_code == 200
        assert quiz_res.json()["passed"] is True
        assert quiz_res.json()["module_status"] == "COMPLETED"
        assert any(r.get("type") == "typing" and r["feedback"]["matched_criteria"] for r in quiz_res.json()["reviews"])

        # Leaderboard and enriched gamification badge catalog must be returned (employees only).
        lb_res = client.get("/api/learning/leaderboard")
        assert lb_res.status_code == 200
        lb_rows = lb_res.json()
        assert len(lb_rows) == 4
        assert all(r["full_name"] != "Arjun Mehta" and r["full_name"] != "Priya Nair" for r in lb_rows)

        me_res = client.get("/api/analytics/employee/me")
        assert me_res.status_code == 200
        gam = me_res.json()["gamification"]
        assert len(gam["badge_catalog"]) == 10
        assert gam["level_title"]

        # Take an assigned assessment and check question-level review explanations.
        assess_res = client.get("/api/learning/my-assessments")
        assert assess_res.status_code == 200
        diag = next(
            a
            for a in assess_res.json()
            if a["title"] == "Velmiq 8-Competency AI Readiness Diagnostic"
        )
        assert len(diag["questions"]) == 16
        assert len(assess_res.json()) == 8
        # Ensure answers/rubrics never leak prior to submission.
        typing_q = next(q for q in diag["questions"] if q["question_type"] == "typing")
        assert "rubric_groups" not in (typing_q.get("metadata") or {})
        assert "sample_answer" not in (typing_q.get("metadata") or {})

        start_res = client.post(
            f"/api/learning/assessments/{diag['assessment_id']}/start",
            headers={"X-CSRF-Token": csrf},
        )
        assert start_res.status_code == 201
        attempt_id = start_res.json()["attempt_id"]

        diag_answers = []
        for q in diag["questions"]:
            qt = q["question_type"]
            if qt == "typing":
                # Keep one secret unredacted on privacy_security typing to test forbidden check.
                if q["competency_key"] == "privacy_security":
                    diag_answers.append(
                        {
                            "question_id": q["id"],
                            "text_answer": "HTTP 502 on /api/checkout with priya@client.com token",
                        }
                    )
                else:
                    diag_answers.append(
                        {
                            "question_id": q["id"],
                            "text_answer": "Analyze ONLY inside <ticket>. Output valid JSON with null for missing fields and strip proxy bias using human audit plus idempotency key fallback.",
                        }
                    )
            elif qt == "multi_select":
                diag_answers.append({"question_id": q["id"], "selected_indices": [1, 2]})
            else:
                diag_answers.append({"question_id": q["id"], "selected_option_index": 1})

        submit_res = client.post(
            f"/api/learning/attempts/{attempt_id}/submit",
            headers={"X-CSRF-Token": csrf},
            json={"answers": diag_answers},
        )
        assert submit_res.status_code == 200
        assert submit_res.json()["status"] == "SUBMITTED"
        assert len(submit_res.json()["question_reviews"]) == 16
        sec_review = next(
            r
            for r in submit_res.json()["question_reviews"]
            if r["question_type"] == "typing" and r["competency_key"] == "privacy_security"
        )
        assert sec_review["is_correct"] is False
        assert sec_review["feedback"]["forbidden_hits"]
        assert submit_res.json()["question_reviews"][0]["explanation"]
        assert "certificate_earned" in submit_res.json()

        # Pass a Certification Exam at 80%+ -> unlocks Certificate & Achievement Badge.
        sec_cert = next(
            a
            for a in assess_res.json()
            if a["category"] == "SECURITY_GOVERNANCE"
        )
        assert sec_cert["passing_score"] == 80.0
        from app.models import AssessmentQuestion

        import uuid as _uuid

        db_q = session_local()
        cert_qs = list(
            db_q.scalars(
                select(AssessmentQuestion)
                .where(
                    AssessmentQuestion.assessment_id == _uuid.UUID(sec_cert["assessment_id"])
                )
                .order_by(AssessmentQuestion.order_index)
            ).all()
        )
        cert_payload = []
        for q_obj in cert_qs:
            if q_obj.question_type == "typing":
                cert_payload.append(
                    {
                        "question_id": str(q_obj.id),
                        "text_answer": (q_obj.metadata_json or {}).get("sample_answer", ""),
                    }
                )
            elif q_obj.question_type == "multi_select":
                cert_payload.append(
                    {
                        "question_id": str(q_obj.id),
                        "selected_indices": (q_obj.metadata_json or {}).get("correct_indices", [0]),
                    }
                )
            else:
                cert_payload.append(
                    {
                        "question_id": str(q_obj.id),
                        "selected_option_index": q_obj.correct_option_index,
                    }
                )
        db_q.close()

        cert_start = client.post(
            f"/api/learning/assessments/{sec_cert['assessment_id']}/start",
            headers={"X-CSRF-Token": csrf},
        )
        assert cert_start.status_code == 201
        cert_submit = client.post(
            f"/api/learning/attempts/{cert_start.json()['attempt_id']}/submit",
            headers={"X-CSRF-Token": csrf},
            json={"answers": cert_payload},
        )
        assert cert_submit.status_code == 200
        assert cert_submit.json()["total_score"] >= 80.0
        assert cert_submit.json()["certificate_earned"] is True
        assert cert_submit.json()["certificate_id"].startswith("VLM-")
        gam_after = client.get("/api/analytics/employee/me").json()["gamification"]
        assert any(
            b["badge_key"] == "high_competency_85" and b["unlocked"]
            for b in gam_after["badge_catalog"]
        )


def test_superadmin_platform_reset_security_and_clean_wipe(analytics_env) -> None:
    app, session_local, _ = analytics_env
    from app.services.seed_service import (
        seed_all_active_organizations,
        seed_demo_organization_and_activity,
    )

    db = session_local()
    seed_demo_organization_and_activity(db)
    db.close()

    with TestClient(app) as client:
        # 1. Org employee cannot call Superadmin platform reset (403).
        emp_login = client.post(
            "/api/auth/login",
            json={"identifier": "maya@apex-velmiq.local", "password": "VelmiqUser!2026"},
        )
        assert emp_login.status_code == 200
        emp_csrf = emp_login.json()["csrf_token"]
        blocked_emp = client.post(
            "/api/superadmin/platform-reset",
            headers={"X-CSRF-Token": emp_csrf},
            json={
                "acknowledge_irreversible": True,
                "confirm_phrase": "DELETE ALL PLATFORM DATA",
                "current_password": "RootPassword!2026",
            },
        )
        assert blocked_emp.status_code == 403

        # 2. Superadmin signs in via unified /api/auth/login.
        sa_login = client.post(
            "/api/auth/login",
            json={"identifier": "root@velmiq.local", "password": "RootPassword!2026"},
        )
        assert sa_login.status_code == 200
        sa_csrf = sa_login.json()["csrf_token"]

        # 3. Missing acknowledgment, wrong phrase, or wrong password must reject cleanly.
        bad_phrase = client.post(
            "/api/superadmin/platform-reset",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "acknowledge_irreversible": True,
                "confirm_phrase": "wrong phrase",
                "current_password": "RootPassword!2026",
            },
        )
        assert bad_phrase.status_code == 400

        bad_pass = client.post(
            "/api/superadmin/platform-reset",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "acknowledge_irreversible": True,
                "confirm_phrase": "DELETE ALL PLATFORM DATA",
                "current_password": "WrongPassword!2026",
            },
        )
        assert bad_pass.status_code == 403

        # 4. Valid multi-factor reset wipes all orgs, org users, courses, and assessments.
        wipe_res = client.post(
            "/api/superadmin/platform-reset",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "acknowledge_irreversible": True,
                "confirm_phrase": "DELETE ALL PLATFORM DATA",
                "current_password": "RootPassword!2026",
            },
        )
        assert wipe_res.status_code == 200
        body = wipe_res.json()
        assert body["organizations_deleted"] >= 2
        assert body["users_deleted"] >= 4
        assert body["modules_deleted"] >= 8
        assert body["assessments_deleted"] >= 3

        # 5. Superadmin session stays alive and platform counts are zeroed.
        dash_res = client.get("/api/superadmin/dashboard")
        assert dash_res.status_code == 200
        assert dash_res.json()["total_organizations"] == 0
        assert dash_res.json()["total_users"] == 0

    # 6. Automatic startup seeding stays skipped after explicit platform reset.
    db_check = session_local()
    skipped = seed_all_active_organizations(db_check)
    assert skipped["demo"]["organization_code"] == "SKIPPED_AFTER_RESET"
    db_check.close()


def test_auto_seed_on_new_org_and_employee_activation(analytics_env, monkeypatch) -> None:
    app, session_local, _ = analytics_env
    from app.models import AssessmentQuestion, Organization, User, UserRole, UserStatus
    from app.services import email_service
    from app.services.invitation_service import accept_invitation

    monkeypatch.setattr(
        email_service,
        "send_invitation_email",
        lambda *_args, **_kwargs: (True, None),
    )

    with TestClient(app) as client:
        sa_login = client.post(
            "/api/auth/login",
            json={"identifier": "root@velmiq.local", "password": "RootPassword!2026"},
        )
        assert sa_login.status_code == 200
        sa_csrf = sa_login.json()["csrf_token"]

        # Creating a new organization auto-seeds 8 courses + 8 real-world assessments (100 questions).
        org_res = client.post(
            "/api/superadmin/organizations",
            headers={"X-CSRF-Token": sa_csrf},
            json={
                "name": "Infopercept",
                "organization_code": "INFOP",
                "official_email": "ops@infopercept.example.com",
                "admin_full_name": "Meet Admin",
                "admin_email": "meet@infopercept.example.com",
                "admin_employee_id": "INF-ADM-1",
            },
        )
        assert org_res.status_code == 201

    db = session_local()
    info_org = db.scalar(
        select(Organization).where(Organization.organization_code == "INFOP")
    )
    assert info_org is not None
    questions = list(
        db.scalars(
            select(AssessmentQuestion).where(
                AssessmentQuestion.organization_id == info_org.id
            )
        ).all()
    )
    assert len(questions) == 76
    distinct_types = {q.question_type for q in questions}
    assert {"mcq", "typing", "multi_select"}.issubset(distinct_types)

    # Create & activate a new employee via invitation -> auto-assigned all 8 courses + 8 assessments.
    from app.schemas.user import EmployeeCreateRequest
    from app.services.user_service import create_employee

    info_admin = db.scalar(
        select(User).where(
            User.organization_id == info_org.id,
            User.role == UserRole.ORGANIZATION_ADMIN.value,
        )
    )
    emp, _inv, raw_token = create_employee(
        db,
        _settings(),
        info_admin,
        info_org.id,
        EmployeeCreateRequest(
            full_name="Krish Patel",
            email="krish@infopercept.example.com",
            employee_id="INF-101",
            designation="Security Analyst",
        ),
    )
    activated = accept_invitation(db, _settings(), raw_token, "StrongPass!2026")
    assert activated.status == UserStatus.ACTIVE.value
    db.close()

    with TestClient(app) as client:
        emp_login = client.post(
            "/api/auth/login",
            json={
                "identifier": "krish@infopercept.example.com",
                "password": "StrongPass!2026",
            },
        )
        assert emp_login.status_code == 200
        my_mods = client.get("/api/learning/my-modules").json()
        my_assess = client.get("/api/learning/my-assessments").json()
        assert len(my_mods) == 8
        assert len(my_assess) == 8
        assert sum(a["question_count"] for a in my_assess) == 76
