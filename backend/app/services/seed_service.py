"""Comprehensive idempotent curriculum, assessment, gamification, and demo org seeder."""

from typing import Any
import uuid

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.core.tenant import enable_rls_auth_bypass
from app.models import (
    Assessment,
    AssessmentAttempt,
    AssessmentQuestion,
    AuditLog,
    Department,
    ModuleAssignment,
    Organization,
    OrganizationStatus,
    Permission,
    TrainingModule,
    User,
    UserPermission,
    UserRole,
    UserStatus,
)
from app.services.curriculum_catalog import (
    build_curriculum_assessments,
    build_curriculum_modules,
)
from app.services.learning_service import (
    assign_assessment_to_users,
    assign_training_module_to_users,
    complete_module_assignment,
    create_assessment,
    create_training_module,
    record_game_attempt,
    start_assessment_attempt,
    start_module_assignment,
    submit_assessment_attempt,
)


def seed_organization_curriculum(
    db: Session,
    *,
    org_id: uuid.UUID,
    actor: User,
    assign_to_employees: bool = True,
) -> dict[str, int]:
    """Idempotently seed all 8 deep courses and 8 real-world assessments into org_id."""
    existing_modules = {
        m.title: m
        for m in db.scalars(
            select(TrainingModule).where(TrainingModule.organization_id == org_id)
        ).all()
    }
    created_modules: list[TrainingModule] = []
    modules_added = 0

    for spec in build_curriculum_modules():
        existing = existing_modules.get(spec["title"])
        if existing is None:
            mod = create_training_module(
                db,
                actor,
                org_id,
                title=spec["title"],
                description=spec["description"],
                competency_key=spec["competency_key"],
                level=spec["level"],
                thumbnail_url=spec["thumbnail_url"],
                video_duration_seconds=spec["video_duration_seconds"],
                lessons=spec["lessons"],
                quiz_questions=spec["quiz_questions"],
                estimated_minutes=spec["estimated_minutes"],
                xp_reward=spec["xp_reward"],
                record_audit=False,
            )
            created_modules.append(mod)
            modules_added += 1
        else:
            # Upgrade older SVG/non-YouTube courses to real YouTube videos + photos + typing quizzes.
            needs_upgrade = (
                existing.thumbnail_url != spec["thumbnail_url"]
                or existing.video_url != spec.get("video_url")
                or not existing.lessons_json
                or not existing.quiz_json
                or not any(q.get("type") == "typing" for q in (existing.quiz_json or []))
            )
            if needs_upgrade:
                existing.level = spec["level"]
                existing.description = spec["description"]
                existing.thumbnail_url = spec["thumbnail_url"]
                existing.video_url = spec.get("video_url")
                existing.video_duration_seconds = spec["video_duration_seconds"]
                existing.estimated_minutes = spec["estimated_minutes"]
                existing.lessons_json = spec["lessons"]
                existing.quiz_json = spec["quiz_questions"]
                db.commit()
            created_modules.append(existing)

    existing_assessments = {
        a.title: a
        for a in db.scalars(
            select(Assessment).where(Assessment.organization_id == org_id)
        ).all()
    }
    created_assessments: list[Assessment] = []
    assessments_added = 0

    for spec in build_curriculum_assessments():
        existing_a = existing_assessments.get(spec["title"])
        if existing_a is None:
            assess = create_assessment(
                db,
                actor,
                org_id,
                title=spec["title"],
                description=spec["description"],
                category=spec["category"],
                difficulty=spec["difficulty"],
                estimated_minutes=spec["estimated_minutes"],
                cover_image_url=spec["cover_image_url"],
                passing_score=spec["passing_score"],
                is_universal=bool(spec.get("is_universal", False)),
                target_competency_key=spec.get("target_competency_key"),
                questions=spec["questions"],
                record_audit=False,
            )
            created_assessments.append(assess)
            assessments_added += 1
        else:
            attempts_cnt = int(
                db.scalar(
                    select(func.count(AssessmentAttempt.id)).where(
                        AssessmentAttempt.assessment_id == existing_a.id
                    )
                )
                or 0
            )
            has_typing = bool(
                db.scalar(
                    select(AssessmentQuestion.id)
                    .where(
                        AssessmentQuestion.assessment_id == existing_a.id,
                        AssessmentQuestion.question_type == "typing",
                    )
                    .limit(1)
                )
            )
            if (
                existing_a.cover_image_url != spec["cover_image_url"]
                or existing_a.passing_score != spec["passing_score"]
                or existing_a.is_universal != bool(spec.get("is_universal", False))
                or existing_a.target_competency_key != spec.get("target_competency_key")
            ):
                existing_a.cover_image_url = spec["cover_image_url"]
                existing_a.description = spec["description"]
                existing_a.passing_score = spec["passing_score"]
                existing_a.is_universal = bool(spec.get("is_universal", False))
                existing_a.target_competency_key = spec.get("target_competency_key")
                db.commit()

            # If unattempted, safely upgrade questions to our interactive typing/multi-select set.
            if attempts_cnt == 0 and not has_typing:
                for old_q in list(
                    db.scalars(
                        select(AssessmentQuestion).where(
                            AssessmentQuestion.assessment_id == existing_a.id
                        )
                    ).all()
                ):
                    db.delete(old_q)
                db.flush()
                existing_a.difficulty = spec["difficulty"]
                existing_a.estimated_minutes = spec["estimated_minutes"]
                existing_a.passing_score = spec["passing_score"]
                for idx, q in enumerate(spec["questions"]):
                    raw_opts = [opt.strip() for opt in (q.get("options") or []) if opt and opt.strip()]
                    db.add(
                        AssessmentQuestion(
                            organization_id=org_id,
                            assessment_id=existing_a.id,
                            competency_key=q["competency_key"],
                            question_type=str(q.get("question_type") or "mcq").lower(),
                            prompt_text=q["prompt_text"].strip(),
                            options_json=raw_opts,
                            correct_option_index=int(q.get("correct_option_index", 0)),
                            metadata_json=q.get("metadata"),
                            explanation=q.get("explanation"),
                            image_url=q.get("image_url"),
                            max_score=float(q.get("max_score", 10.0)),
                            order_index=idx,
                        )
                    )
                db.commit()
            created_assessments.append(existing_a)

    assignments_created = 0
    if assign_to_employees:
        org_employees = list(
            db.scalars(
                select(User).where(
                    User.organization_id == org_id,
                    User.role == UserRole.EMPLOYEE.value,
                    User.status == UserStatus.ACTIVE.value,
                )
            ).all()
        )
        emp_ids = [e.id for e in org_employees]
        if emp_ids:
            for mod in created_modules:
                assignments_created += assign_training_module_to_users(
                    db, actor, org_id, mod.id, emp_ids, record_audit=False
                )
            for assess in created_assessments:
                assignments_created += assign_assessment_to_users(
                    db, actor, org_id, assess.id, emp_ids, record_audit=False
                )

    if modules_added or assessments_added or assignments_created:
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="CURRICULUM_SEEDED",
                target_type="ORGANIZATION",
                target_id=str(org_id),
                description=(
                    f"Seeded {modules_added} starter course(s), {assessments_added} assessment(s), "
                    f"and {assignments_created} employee assignment(s)."
                ),
            )
        )
        db.commit()

    return {
        "modules_added": modules_added,
        "assessments_added": assessments_added,
        "assignments_created": assignments_created,
    }


def ensure_employee_assigned_curriculum(
    db: Session,
    *,
    org_id: uuid.UUID,
    actor: User,
    employee: User,
) -> dict[str, int]:
    """Ensure starter org curriculum exists and assign all org modules/assessments to employee."""
    existing_mods = list(
        db.scalars(
            select(TrainingModule).where(TrainingModule.organization_id == org_id)
        ).all()
    )
    existing_assess = list(
        db.scalars(
            select(Assessment).where(Assessment.organization_id == org_id)
        ).all()
    )

    seeded_stats = {"modules_added": 0, "assessments_added": 0, "assignments_created": 0}
    if not existing_mods and not existing_assess:
        seeded_stats = seed_organization_curriculum(
            db, org_id=org_id, actor=actor, assign_to_employees=False
        )
        existing_mods = list(
            db.scalars(
                select(TrainingModule).where(TrainingModule.organization_id == org_id)
            ).all()
        )
        existing_assess = list(
            db.scalars(
                select(Assessment).where(Assessment.organization_id == org_id)
            ).all()
        )

    assigned = 0
    for mod in existing_mods:
        assigned += assign_training_module_to_users(
            db, actor, org_id, mod.id, [employee.id], record_audit=False
        )
    for assess in existing_assess:
        assigned += assign_assessment_to_users(
            db, actor, org_id, assess.id, [employee.id], record_audit=False
        )

    if assigned:
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="CURRICULUM_AUTO_ASSIGNED",
                target_type="USER",
                target_id=str(employee.id),
                description=f"Auto-assigned {assigned} starter course/assessment items to {employee.email}.",
            )
        )
        db.commit()

    return {
        "modules_added": seeded_stats["modules_added"],
        "assessments_added": seeded_stats["assessments_added"],
        "assignments_created": seeded_stats["assignments_created"] + assigned,
    }


def seed_demo_organization_and_activity(db: Session) -> dict[str, Any]:
    """Create the idempotent 'Apex AI Academy' demo organization with users and rich activity."""
    enable_rls_auth_bypass(db)
    org = db.scalar(
        select(Organization).where(Organization.organization_code == "APEX")
    )
    created_org = False
    if org is None:
        org = Organization(
            name="Apex AI Academy",
            organization_code="APEX",
            official_email="academy@apex-velmiq.local",
            contact_number="+1-415-555-0192",
            address="540 Howard St, San Francisco, CA",
            status=OrganizationStatus.ACTIVE.value,
        )
        db.add(org)
        db.commit()
        db.refresh(org)
        created_org = True

    dept_names = ("Product Engineering", "Revenue Operations", "Trust & Security")
    depts: dict[str, Department] = {}
    for dname in dept_names:
        dept = db.scalar(
            select(Department).where(
                Department.organization_id == org.id,
                Department.name == dname,
            )
        )
        if dept is None:
            dept = Department(
                organization_id=org.id,
                name=dname,
                description=f"{dname} AI readiness & governance cohort",
            )
            db.add(dept)
            db.commit()
            db.refresh(dept)
        depts[dname] = dept

    def _ensure_user(
        *,
        email: str,
        full_name: str,
        employee_id: str,
        role: str,
        password: str,
        dept_name: str | None,
        designation: str,
    ) -> User:
        u = db.scalar(
            select(User).where(
                User.organization_id == org.id,
                User.email == email,
            )
        )
        if u is None:
            u = User(
                organization_id=org.id,
                full_name=full_name,
                email=email,
                employee_id=employee_id,
                password_hash=hash_password(password),
                role=role,
                department_id=depts[dept_name].id if dept_name else None,
                designation=designation,
                status=UserStatus.ACTIVE.value,
                is_verified=True,
            )
            db.add(u)
            db.commit()
            db.refresh(u)
        return u

    admin_user = _ensure_user(
        email="admin@apex-velmiq.local",
        full_name="Arjun Mehta",
        employee_id="APX-ADM-01",
        role=UserRole.ORGANIZATION_ADMIN.value,
        password="VelmiqAdmin!2026",
        dept_name=None,
        designation="VP of AI Enablement",
    )
    sub_admin = _ensure_user(
        email="lead@apex-velmiq.local",
        full_name="Priya Nair",
        employee_id="APX-SUB-01",
        role=UserRole.SUB_ADMIN.value,
        password="VelmiqSub!2026",
        dept_name="Product Engineering",
        designation="Engineering Learning Lead",
    )
    sub_perm_names = (
        "employee.view",
        "assessment.view",
        "assessment.assign",
        "training.view",
        "training.assign",
        "reports.view",
        "reports.export",
    )
    existing_sub_perms = {
        up.permission.permission_name
        for up in db.scalars(
            select(UserPermission).where(UserPermission.user_id == sub_admin.id)
        ).all()
        if up.permission is not None
    }
    for pname in sub_perm_names:
        if pname not in existing_sub_perms:
            perm = db.scalar(
                select(Permission).where(Permission.permission_name == pname)
            )
            if perm is not None:
                db.add(
                    UserPermission(
                        user_id=sub_admin.id,
                        permission_id=perm.id,
                        granted_by=admin_user.id,
                    )
                )
    db.commit()

    maya = _ensure_user(
        email="maya@apex-velmiq.local",
        full_name="Maya Lin",
        employee_id="APX-101",
        role=UserRole.EMPLOYEE.value,
        password="VelmiqUser!2026",
        dept_name="Product Engineering",
        designation="Senior AI Product Engineer",
    )
    rohan = _ensure_user(
        email="rohan@apex-velmiq.local",
        full_name="Rohan Verma",
        employee_id="APX-102",
        role=UserRole.EMPLOYEE.value,
        password="VelmiqUser!2026",
        dept_name="Revenue Operations",
        designation="Operations Analyst",
    )
    elena = _ensure_user(
        email="elena@apex-velmiq.local",
        full_name="Elena Rostova",
        employee_id="APX-103",
        role=UserRole.EMPLOYEE.value,
        password="VelmiqUser!2026",
        dept_name="Trust & Security",
        designation="Principal Security Specialist",
    )
    dev_user = _ensure_user(
        email="dev@apex-velmiq.local",
        full_name="Dev Patel",
        employee_id="APX-104",
        role=UserRole.EMPLOYEE.value,
        password="VelmiqUser!2026",
        dept_name="Product Engineering",
        designation="Associate AI Engineer",
    )

    curriculum_stats = seed_organization_curriculum(
        db, org_id=org.id, actor=admin_user, assign_to_employees=True
    )

    if created_org:
        _seed_employee_journeys(db, org.id, maya, rohan, elena, dev_user)

    return {
        "organization_code": org.organization_code,
        "created_org": created_org,
        **curriculum_stats,
    }


def _seed_employee_journeys(
    db: Session,
    org_id: uuid.UUID,
    maya: User,
    rohan: User,
    elena: User,
    dev_user: User,
) -> None:
    """Populate realistic multi-attempt assessments, modules, and games for APEX demo users."""
    diag = db.scalar(
        select(Assessment)
        .where(
            Assessment.organization_id == org_id,
            Assessment.title == "Velmiq 8-Competency AI Readiness Diagnostic",
        )
        .limit(1)
    )
    sec_exam = db.scalar(
        select(Assessment)
        .where(
            Assessment.organization_id == org_id,
            Assessment.title == "Enterprise AI Security, Privacy & Prompt Injection Exam",
        )
        .limit(1)
    )

    def _submit_exam(user: User, assess: Assessment, miss_every_nth: int | None) -> None:
        questions = list(
            db.scalars(
                select(AssessmentQuestion)
                .where(AssessmentQuestion.assessment_id == assess.id)
                .order_by(AssessmentQuestion.order_index)
            ).all()
        )
        if not questions:
            return
        attempt = start_assessment_attempt(db, user, assess.id)
        answers = []
        for idx, q in enumerate(questions):
            wrong = miss_every_nth is not None and (idx % miss_every_nth == 0)
            q_kind = (q.question_type or "mcq").lower()
            meta = q.metadata_json or {}
            if q_kind == "typing":
                answers.append(
                    {
                        "question_id": q.id,
                        "text_answer": (
                            "Need to review this topic further."
                            if wrong
                            else meta.get("sample_answer", "Verified structured answer.")
                        ),
                    }
                )
            elif q_kind == "multi_select":
                expected = list(meta.get("correct_indices") or [q.correct_option_index])
                answers.append(
                    {
                        "question_id": q.id,
                        "selected_indices": [0] if wrong else expected,
                    }
                )
            else:
                opts = q.options_json or ["A", "B"]
                chosen = (
                    (q.correct_option_index + 1) % len(opts)
                    if wrong
                    else q.correct_option_index
                )
                answers.append({"question_id": q.id, "selected_option_index": chosen})
        submit_assessment_attempt(db, user, attempt.id, answers)

    if diag is not None:
        _submit_exam(maya, diag, miss_every_nth=3)
        _submit_exam(maya, diag, miss_every_nth=8)
        _submit_exam(rohan, diag, miss_every_nth=3)
        _submit_exam(elena, diag, miss_every_nth=15)

    if sec_exam is not None:
        _submit_exam(elena, sec_exam, miss_every_nth=None)
        _submit_exam(maya, sec_exam, miss_every_nth=8)

    maya_mods = list(
        db.scalars(
            select(ModuleAssignment).where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.user_id == maya.id,
            )
        ).all()
    )
    for ma in maya_mods[:4]:
        complete_module_assignment(db, maya, ma.id)
    if len(maya_mods) > 4:
        start_module_assignment(db, maya, maya_mods[4].id)

    elena_mods = list(
        db.scalars(
            select(ModuleAssignment).where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.user_id == elena.id,
            )
        ).all()
    )
    for ma in elena_mods:
        complete_module_assignment(db, elena, ma.id)

    rohan_mods = list(
        db.scalars(
            select(ModuleAssignment).where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.user_id == rohan.id,
            )
        ).all()
    )
    if rohan_mods:
        complete_module_assignment(db, rohan, rohan_mods[0].id)
    if len(rohan_mods) > 1:
        start_module_assignment(db, rohan, rohan_mods[1].id)

    dev_mods = list(
        db.scalars(
            select(ModuleAssignment).where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.user_id == dev_user.id,
            )
        ).all()
    )
    if dev_mods:
        start_module_assignment(db, dev_user, dev_mods[0].id)

    record_game_attempt(
        db,
        maya,
        game_key="prompt_precision",
        game_title="Prompt Precision Lab",
        competency_key="prompt_engineering",
        correct_count=5,
        total_count=5,
    )
    record_game_attempt(
        db,
        maya,
        game_key="hallucination_spotter",
        game_title="Hallucination Spotter",
        competency_key="critical_verification",
        correct_count=4,
        total_count=5,
    )
    record_game_attempt(
        db,
        elena,
        game_key="privacy_guard",
        game_title="PII Privacy Redactor",
        competency_key="privacy_security",
        correct_count=5,
        total_count=5,
    )
    record_game_attempt(
        db,
        rohan,
        game_key="prompt_precision",
        game_title="Prompt Precision Lab",
        competency_key="prompt_engineering",
        correct_count=3,
        total_count=5,
    )


def seed_all_active_organizations(
    db: Session, *, assign_to_employees: bool = True, force: bool = False
) -> dict[str, Any]:
    """Ensure active orgs receive starter curriculum; skip demo APEX if previously wiped.

    If a Superadmin previously wiped the platform (PLATFORM_DATA_RESET audit log) and
    force=False, creating the APEX demo org stays skipped, while real active orgs created
    afterward still sync their starter courses & assessments on startup.
    """
    enable_rls_auth_bypass(db)
    was_reset = False
    if not force:
        was_reset = (
            db.scalar(
                select(AuditLog)
                .where(AuditLog.action == "PLATFORM_DATA_RESET")
                .limit(1)
            )
            is not None
        )

    if was_reset:
        demo_result: dict[str, Any] = {
            "organization_code": "SKIPPED_AFTER_RESET",
            "created_org": False,
            "modules_added": 0,
            "assessments_added": 0,
            "assignments_created": 0,
        }
    else:
        demo_result = seed_demo_organization_and_activity(db)

    other_orgs = list(
        db.scalars(
            select(Organization).where(
                Organization.status == OrganizationStatus.ACTIVE.value,
                Organization.organization_code != "APEX",
            )
        ).all()
    )
    synced_orgs = 0
    for org in other_orgs:
        actor = db.scalar(
            select(User)
            .where(
                User.organization_id == org.id,
                User.role == UserRole.ORGANIZATION_ADMIN.value,
            )
            .limit(1)
        )
        if actor is None:
            actor = db.scalar(
                select(User).where(User.role == UserRole.SUPERADMIN.value).limit(1)
            )
        if actor is not None:
            seed_organization_curriculum(
                db,
                org_id=org.id,
                actor=actor,
                assign_to_employees=assign_to_employees,
            )
            synced_orgs += 1

    return {
        "demo": demo_result,
        "other_orgs_synced": synced_orgs,
    }
