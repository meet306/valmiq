"""Tests for Dynamic Multi-Domain LMS, Study Materials, Universal Tests, and Groq Gap Analysis."""

import base64
from contextlib import contextmanager
import json
from pathlib import Path
import urllib.request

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
    Department,
    Organization,
    OrganizationStatus,
    Role,
    User,
    UserRole,
    UserStatus,
)
from app.permissions.rbac import seed_permissions
from app.services.superadmin_service import initialize_superadmin


def _settings() -> Settings:
    return Settings(
        ENVIRONMENT="development",
        APP_NAME="Velmiq",
        DATABASE_URL="postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test",
        APP_SECRET_KEY="test_secret_key_for_velmiq_phase10_at_least_32_chars",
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
def lms_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    rate_limiter.reset()
    db_path = tmp_path / "phase10_lms.db"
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
        name="Alpha LMS Corp",
        organization_code="ALMS",
        official_email="ops@alms.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    org_b = Organization(
        name="Beta LMS Corp",
        organization_code="BLMS",
        official_email="ops@blms.example.com",
        status=OrganizationStatus.ACTIVE.value,
    )
    db.add_all([org_a, org_b])
    db.flush()

    dept = Department(organization_id=org_a.id, name="Cloud Engineering")
    db.add(dept)
    db.flush()

    pw = hash_password("LmsPass!2026")
    admin_a = User(
        organization_id=org_a.id,
        full_name="Alpha Admin",
        email="admin@alms.example.com",
        employee_id="ALM-1",
        password_hash=pw,
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    emp_a = User(
        organization_id=org_a.id,
        full_name="Alice Learner",
        email="alice@alms.example.com",
        employee_id="EMP-10",
        department_id=dept.id,
        designation="Cloud Engineer",
        password_hash=pw,
        role=UserRole.EMPLOYEE.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    admin_b = User(
        organization_id=org_b.id,
        full_name="Beta Admin",
        email="admin@blms.example.com",
        employee_id="BLM-1",
        password_hash=pw,
        role=UserRole.ORGANIZATION_ADMIN.value,
        status=UserStatus.ACTIVE.value,
        is_verified=True,
    )
    db.add_all([admin_a, emp_a, admin_b])
    db.commit()
    db.close()

    monkeypatch.setenv(
        "DATABASE_URL", "postgresql+psycopg2://postgres:testpass@localhost:5432/velmiq_test"
    )
    monkeypatch.setenv(
        "APP_SECRET_KEY", "test_secret_key_for_velmiq_phase10_at_least_32_chars"
    )
    monkeypatch.setenv("FRONTEND_URL", "http://localhost:5173")
    monkeypatch.setenv("BACKEND_URL", "http://localhost:8000")
    monkeypatch.setenv("SUPERADMIN_USERNAME", "velmiq_root")
    monkeypatch.setenv("SUPERADMIN_EMAIL", "root@velmiq.local")
    monkeypatch.setenv("SUPERADMIN_PASSWORD", "RootPassword!2026")
    monkeypatch.setenv("SMTP_HOST", "localhost")
    monkeypatch.setenv("SMTP_PORT", "587")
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


def _login(client: TestClient, org_code: str, email: str) -> str:
    res = client.post(
        "/api/auth/login",
        json={
            "organization_code": org_code,
            "identifier": email,
            "password": "LmsPass!2026",
        },
    )
    assert res.status_code == 200
    return res.json()["csrf_token"]


def test_dynamic_skills_materials_course_universal_test_and_groq_gap_flow(
    lms_env, monkeypatch: pytest.MonkeyPatch
) -> None:
    app, _session_local = lms_env

    # Configure fake Groq API key and mock HTTP response.
    monkeypatch.setenv("GROQ_API_KEY", "gsk_test_mock_key")
    get_settings.cache_clear()

    def fake_urlopen(req, timeout=15):
        payload = json.loads(req.data.decode("utf-8"))
        user_ctx = json.loads(payload["messages"][1]["content"])
        mod_id = user_ctx["available_courses"][0]["id"]
        exam_id = user_ctx["available_certification_exams"][0]["id"]
        ai_json = {
            "overall_summary": "Alice excelled in Python basics but needs Cloud Security hardening.",
            "strengths": ["Python Automation (100% — ready for certification)"],
            "skill_gaps": [
                {
                    "competency_key": "cloud_security",
                    "priority": "HIGH",
                    "gap_reason": "Missed least-privilege IAM policy principles on Cloud Security.",
                    "study_plan": "Complete the IAM Hardening course and study the attached PDF guide, then take the Cloud Security exam.",
                    "recommended_module_id": mod_id,
                    "recommended_assessment_id": exam_id,
                }
            ],
            "next_steps": [
                "Open Cloud Security IAM Hardening course.",
                "Download the IAM Playbook PDF and pass the typing quiz.",
                "Pass the Cloud Security Certification Exam at 80%+.",
            ],
        }
        outer = json.dumps({"choices": [{"message": {"content": json.dumps(ai_json)}}]}).encode(
            "utf-8"
        )

        @contextmanager
        def _cm():
            class _Resp:
                def read(self):
                    return outer

            yield _Resp()

        return _cm()

    monkeypatch.setattr(urllib.request, "urlopen", fake_urlopen)

    with TestClient(app) as client:
        # 1. Admin creates 2 custom non-AI skills.
        csrf_a = _login(client, "ALMS", "admin@alms.example.com")
        c1 = client.post(
            "/api/learning/competencies",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "label": "Cloud Security",
                "description": "IAM least privilege, KMS encryption, and network segmentation",
                "category": "CLOUD",
            },
        )
        assert c1.status_code == 201
        assert c1.json()["key"] == "cloud_security"
        assert c1.json()["is_custom"] is True

        c2 = client.post(
            "/api/learning/competencies",
            headers={"X-CSRF-Token": csrf_a},
            json={"label": "Python Automation", "category": "ENGINEERING"},
        )
        assert c2.status_code == 201

        comps_a = client.get("/api/learning/competencies").json()
        assert any(c["key"] == "cloud_security" for c in comps_a)

        # 2. Admin uploads a downloadable study guide PDF (bytes).
        raw_bytes = b"%PDF-1.4\n%Velmiq IAM Hardening Playbook\n"
        mat_res = client.post(
            "/api/learning/materials",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "title": "IAM Least-Privilege Playbook",
                "file_name": "iam-playbook.pdf",
                "content_type": "application/pdf",
                "content_base64": base64.b64encode(raw_bytes).decode("ascii"),
            },
        )
        assert mat_res.status_code == 201
        mat_id = mat_res.json()["id"]

        # 3. Admin creates rich multi-lesson course linked to material + typing quiz.
        mod_res = client.post(
            "/api/learning/modules",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "title": "Cloud Security & IAM Hardening",
                "description": "Video, reading playbook, downloadable PDF, and IAM typing check.",
                "competency_key": "cloud_security",
                "level": "INTERMEDIATE",
                "video_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                "estimated_minutes": 25,
                "xp_reward": 120,
                "material_ids": [mat_id],
                "assign_to_all_employees": True,
                "lessons": [
                    {
                        "id": "cs_l1",
                        "title": "Watch: IAM Least Privilege",
                        "type": "video",
                        "duration_minutes": 10,
                        "video_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                        "summary": "Core IAM boundary and role assumption principles.",
                    },
                    {
                        "id": "cs_l2",
                        "title": "Reading: S3 & KMS Guardrails",
                        "type": "reading",
                        "duration_minutes": 8,
                        "summary": "Never use Resource: * with Action: *. Enforce MFA and KMS envelope keys.",
                        "key_points": [
                            "Scope IAM policies to exact ARN prefixes.",
                            "Deny unencrypted S3 PutObject requests.",
                        ],
                    },
                ],
                "quiz_questions": [
                    {
                        "id": "cs_q1",
                        "question_type": "typing",
                        "prompt": "Write two IAM guardrails to replace an overly broad wildcard admin policy.",
                        "rubric_groups": [["least privilege", "arn", "scope"], ["deny", "mfa", "kms"]],
                        "forbidden_patterns": [],
                        "min_words": 4,
                        "explanation": "Use least privilege ARN scoping and enforce MFA or explicit deny boundaries.",
                    }
                ],
            },
        )
        assert mod_res.status_code == 201
        mod_id = mod_res.json()["id"]

        # 4. Admin creates a Certification Exam for cloud_security + a Universal Diagnostic Test.
        cert_res = client.post(
            "/api/learning/assessments",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "title": "Cloud Security Specialist Exam",
                "description": "80%+ certification gate for Cloud Security",
                "category": "CLOUD",
                "passing_score": 80,
                "is_universal": False,
                "target_competency_key": "cloud_security",
                "assign_to_all_employees": True,
                "questions": [
                    {
                        "competency_key": "cloud_security",
                        "question_type": "mcq",
                        "prompt_text": "Which IAM approach prevents lateral privilege escalation?",
                        "options": [
                            "Grant s3:* on all buckets",
                            "Enforce least-privilege ARN policies and permissions boundaries",
                        ],
                        "correct_option_index": 1,
                    }
                ],
            },
        )
        assert cert_res.status_code == 201
        cert_id = cert_res.json()["id"]

        univ_res = client.post(
            "/api/learning/assessments",
            headers={"X-CSRF-Token": csrf_a},
            json={
                "title": "Company-Wide Onboarding Diagnostic",
                "description": "Universal entry test for all employees",
                "is_universal": True,
                "assign_to_all_employees": True,
                "questions": [
                    {
                        "competency_key": "cloud_security",
                        "question_type": "mcq",
                        "prompt_text": "Should production CI roles use Action: * on Resource: *?",
                        "options": ["Yes, for speed", "No, scope actions and ARNs strictly"],
                        "correct_option_index": 1,
                    },
                    {
                        "competency_key": "python_automation",
                        "question_type": "mcq",
                        "prompt_text": "Which stdlib module validates subprocess args safely without shell=True?",
                        "options": ["subprocess.run with list args", "os.system string concatenation"],
                        "correct_option_index": 0,
                    },
                ],
            },
        )
        assert univ_res.status_code == 201
        univ_id = univ_res.json()["id"]

        # 5. Cross-tenant isolation check (Beta Admin cannot see Alpha skills or download PDF).
        csrf_b = _login(client, "BLMS", "admin@blms.example.com")
        comps_b = client.get("/api/learning/competencies").json()
        assert not any(c["key"] == "cloud_security" for c in comps_b)
        dl_forbidden = client.get(f"/api/learning/materials/{mat_id}/download")
        assert dl_forbidden.status_code == 404
        del_forbidden = client.delete(
            "/api/learning/competencies/cloud_security",
            headers={"X-CSRF-Token": csrf_b},
        )
        assert del_forbidden.status_code == 404

        # 6. Employee logs in, sees auto-assigned Universal Test, downloads PDF, fails cloud_security.
        csrf_emp = _login(client, "ALMS", "alice@alms.example.com")
        my_assess = client.get("/api/learning/my-assessments").json()
        univ_entry = next(a for a in my_assess if a["assessment_id"] == univ_id)
        assert univ_entry["is_universal"] is True

        dl_ok = client.get(f"/api/learning/materials/{mat_id}/download")
        assert dl_ok.status_code == 200
        assert dl_ok.content == raw_bytes

        start_res = client.post(
            f"/api/learning/assessments/{univ_id}/start",
            headers={"X-CSRF-Token": csrf_emp},
        )
        assert start_res.status_code == 201
        start_data = start_res.json()
        q_cloud = next(
            q for q in univ_entry["questions"] if q["competency_key"] == "cloud_security"
        )
        q_py = next(
            q for q in univ_entry["questions"] if q["competency_key"] == "python_automation"
        )

        sub_res = client.post(
            f"/api/learning/attempts/{start_data['attempt_id']}/submit",
            headers={"X-CSRF-Token": csrf_emp},
            json={
                "answers": [
                    {"question_id": q_cloud["id"], "selected_option_index": 0},
                    {"question_id": q_py["id"], "selected_option_index": 0},
                ]
            },
        )
        assert sub_res.status_code == 200
        sub_data = sub_res.json()
        assert sub_data["ai_analysis"]["provider"] == "groq"
        assert sub_data["ai_analysis"]["skill_gaps"][0]["competency_key"] == "cloud_security"
        assert sub_data["ai_analysis"]["skill_gaps"][0]["recommended_module_id"] == mod_id
        assert sub_data["ai_analysis"]["skill_gaps"][0]["recommended_assessment_id"] == cert_id

        # Review endpoint & analytics endpoint expose Groq AI analysis + custom skills cleanly.
        review = client.get(f"/api/learning/attempts/{start_data['attempt_id']}/review").json()
        assert review["ai_analysis"]["provider"] == "groq"

        emp_analytics = client.get("/api/analytics/employee/me").json()
        assert emp_analytics["latest_ai_analysis"]["provider"] == "groq"
        assert any(c["key"] == "cloud_security" for c in emp_analytics["competencies"])
        assert str(emp_analytics["recommendations"][0]["recommended_module_id"]) == mod_id
        assert str(emp_analytics["recommendations"][0]["recommended_assessment_id"]) == cert_id

        # 7. Employee opens recommended module, views reading + PDF materials, passes typing quiz.
        my_mods = client.get("/api/learning/my-modules").json()
        mod_assign = next(m for m in my_mods if m["module_id"] == mod_id)
        assert len(mod_assign["materials"]) == 1
        assert mod_assign["materials"][0]["file_name"] == "iam-playbook.pdf"

        quiz_res = client.post(
            f"/api/learning/my-modules/{mod_assign['assignment_id']}/quiz",
            headers={"X-CSRF-Token": csrf_emp},
            json={
                "answers": [
                    {
                        "question_id": "cs_q1",
                        "text_answer": "Apply least privilege ARN boundaries and enforce MFA with explicit deny guardrails.",
                    }
                ]
            },
        )
        assert quiz_res.status_code == 200
        assert quiz_res.json()["passed"] is True

        # 8. Also verify deterministic fallback when GROQ_API_KEY is unset + admin delete works.
        monkeypatch.delenv("GROQ_API_KEY", raising=False)
        get_settings.cache_clear()
        start2 = client.post(
            f"/api/learning/assessments/{univ_id}/start",
            headers={"X-CSRF-Token": csrf_emp},
        ).json()
        sub2 = client.post(
            f"/api/learning/attempts/{start2['attempt_id']}/submit",
            headers={"X-CSRF-Token": csrf_emp},
            json={
                "answers": [
                    {"question_id": q_cloud["id"], "selected_option_index": 0},
                    {"question_id": q_py["id"], "selected_option_index": 0},
                ]
            },
        ).json()
        assert sub2["ai_analysis"]["provider"] == "deterministic"
        assert sub2["ai_analysis"]["skill_gaps"][0]["recommended_module_id"] == mod_id

        # 9. Admin org analytics & CSV export dynamically render custom competencies.
        _login(client, "ALMS", "admin@alms.example.com")
        org_analytics = client.get("/api/analytics/organization").json()
        assert any(c["key"] == "cloud_security" for c in org_analytics["competency_distribution"])
        csv_res = client.get("/api/analytics/export?include_individual_details=true")
        assert csv_res.status_code == 200
        assert "Cloud Security" in csv_res.text
