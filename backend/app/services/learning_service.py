"""Learning, assessment execution, game tracking, and employee activity services."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta, timezone
from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Assessment,
    AssessmentAssignment,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResponse,
    AuditLog,
    EmployeeActivity,
    EmployeeBadge,
    EmployeeGamificationProfile,
    EmployeeSkillSnapshot,
    GameAttempt,
    LearningRecommendation,
    ModuleAssignment,
    Organization,
    TrainingModule,
    User,
    UserRole,
)


@dataclass(frozen=True)
class CompetencyDefinition:
    """Canonical definition for one of Velmiq's eight AI competencies."""

    key: str
    label: str
    description: str


COMPETENCIES: tuple[CompetencyDefinition, ...] = (
    CompetencyDefinition(
        "prompt_engineering",
        "Prompt Engineering",
        "Structuring clear, reliable instructions and context for AI models.",
    ),
    CompetencyDefinition(
        "ai_ethics_safety",
        "AI Ethics & Safety",
        "Identifying bias, fairness risks, and responsible AI guardrails.",
    ),
    CompetencyDefinition(
        "critical_verification",
        "Critical Verification",
        "Detecting hallucinations and validating AI outputs against evidence.",
    ),
    CompetencyDefinition(
        "data_literacy",
        "Data & Context Literacy",
        "Preparing clean inputs, structured context, and interpreting metrics.",
    ),
    CompetencyDefinition(
        "workflow_automation",
        "Workflow Automation",
        "Integrating AI steps reliably into repeatable business workflows.",
    ),
    CompetencyDefinition(
        "domain_application",
        "Domain Application",
        "Applying AI capabilities effectively to role-specific problems.",
    ),
    CompetencyDefinition(
        "privacy_security",
        "Privacy & Security",
        "Protecting sensitive data, PII, and credentials in AI tools.",
    ),
    CompetencyDefinition(
        "collaboration_communication",
        "Human-AI Collaboration",
        "Reviewing, iterating, and communicating AI-assisted work clearly.",
    ),
)

COMPETENCY_MAP: dict[str, CompetencyDefinition] = {c.key: c for c in COMPETENCIES}
COMPETENCY_KEYS: frozenset[str] = frozenset(COMPETENCY_MAP.keys())

LEVEL_STEP_XP = 250
LEVEL_TITLES: tuple[str, ...] = (
    "AI Explorer",
    "Prompt Apprentice",
    "Context Practitioner",
    "Applied AI Specialist",
    "Workflow Architect",
    "AI Safety Steward",
    "Principal AI Strategist",
    "Velmiq Vanguard",
)


@dataclass(frozen=True)
class BadgeDefinition:
    """Canonical gamification badge definition."""

    key: str
    name: str
    description: str
    tier: str
    criteria: str


BADGE_CATALOG: tuple[BadgeDefinition, ...] = (
    BadgeDefinition(
        "first_assessment",
        "First Assessment Completed",
        "Submitted your first AI skills assessment.",
        "BRONZE",
        "Submit any assigned AI assessment",
    ),
    BadgeDefinition(
        "high_competency_85",
        "Velmiq Certified (80%+)",
        "Passed an AI Certification or Diagnostic Exam with 80% or higher.",
        "GOLD",
        "Score 80%+ on any certification or readiness exam",
    ),
    BadgeDefinition(
        "first_module",
        "Continuous Learner",
        "Completed your first assigned AI training module.",
        "BRONZE",
        "Complete 1 training module",
    ),
    BadgeDefinition(
        "modules_4_master",
        "Curriculum Builder",
        "Completed 4 or more training modules across core competencies.",
        "SILVER",
        "Complete 4 training modules",
    ),
    BadgeDefinition(
        "modules_all_8",
        "AI Academy Graduate",
        "Completed training modules covering all 8 AI competencies.",
        "PLATINUM",
        "Complete 1 module in all 8 competencies",
    ),
    BadgeDefinition(
        "first_game",
        "Practice Challenger",
        "Completed your first AI skill practice game.",
        "BRONZE",
        "Finish 1 practice drill in Skill Arena",
    ),
    BadgeDefinition(
        "game_perfect_100",
        "Flawless Precision",
        "Achieved 100% accuracy in an interactive practice drill.",
        "GOLD",
        "Score 100% accuracy in any Skill Arena drill",
    ),
    BadgeDefinition(
        "streak_3_days",
        "3-Day Learning Streak",
        "Completed learning activities on 3 consecutive days.",
        "SILVER",
        "Maintain a 3-day active learning streak",
    ),
    BadgeDefinition(
        "streak_7_days",
        "7-Day Mastery Streak",
        "Sustained daily AI learning across 7 consecutive days.",
        "GOLD",
        "Maintain a 7-day active learning streak",
    ),
    BadgeDefinition(
        "xp_1000",
        "1,000 XP Vanguard",
        "Accumulated 1,000+ engagement XP across lessons, quizzes, and drills.",
        "PLATINUM",
        "Earn 1,000 total engagement XP",
    ),
)


def get_level_metadata(xp_total: int) -> dict[str, Any]:
    """Compute level number, title, and XP progress within current level."""
    level = 1 + (max(0, xp_total) // LEVEL_STEP_XP)
    xp_in_level = max(0, xp_total) % LEVEL_STEP_XP
    title_idx = min(level - 1, len(LEVEL_TITLES) - 1)
    return {
        "level": level,
        "level_title": LEVEL_TITLES[title_idx],
        "xp_in_level": xp_in_level,
        "xp_for_next_level": LEVEL_STEP_XP,
        "xp_to_next_level": LEVEL_STEP_XP - xp_in_level,
        "level_progress_percent": round((xp_in_level / LEVEL_STEP_XP) * 100.0, 1),
    }


def validate_competency_key(key: str) -> str:
    """Validate and return a canonical competency key."""
    cleaned = key.strip().lower()
    if cleaned not in COMPETENCY_KEYS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid competency_key '{key}'.",
        )
    return cleaned


def record_employee_activity(
    db: Session,
    *,
    organization_id: uuid.UUID,
    user_id: uuid.UUID,
    activity_type: str,
    reference_type: str,
    reference_id: str,
    title: str,
    details: dict[str, Any] | None = None,
    occurred_at: datetime | None = None,
) -> EmployeeActivity:
    """Persist a structured employee learning/assessment activity event."""
    event = EmployeeActivity(
        organization_id=organization_id,
        user_id=user_id,
        activity_type=activity_type,
        reference_type=reference_type,
        reference_id=reference_id,
        title=title,
        details_json=details,
        occurred_at=occurred_at or datetime.now(timezone.utc),
    )
    db.add(event)
    return event


def _get_or_create_gamification_profile(
    db: Session, org_id: uuid.UUID, user_id: uuid.UUID
) -> EmployeeGamificationProfile:
    profile = db.scalar(
        select(EmployeeGamificationProfile).where(
            EmployeeGamificationProfile.user_id == user_id
        )
    )
    if profile is None:
        profile = EmployeeGamificationProfile(
            organization_id=org_id,
            user_id=user_id,
            xp_total=0,
            level=1,
            current_streak_days=0,
            longest_streak_days=0,
        )
        db.add(profile)
        db.flush()
    return profile


def _unlock_badge_if_missing(
    db: Session,
    *,
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    badge_key: str,
    badge_name: str,
    description: str,
    occurred_at: datetime,
) -> None:
    existing = db.scalar(
        select(EmployeeBadge).where(
            EmployeeBadge.user_id == user_id,
            EmployeeBadge.badge_key == badge_key,
        )
    )
    if existing is not None:
        return
    badge = EmployeeBadge(
        organization_id=org_id,
        user_id=user_id,
        badge_key=badge_key,
        badge_name=badge_name,
        description=description,
        unlocked_at=occurred_at,
    )
    db.add(badge)
    db.flush()
    record_employee_activity(
        db,
        organization_id=org_id,
        user_id=user_id,
        activity_type="BADGE_UNLOCKED",
        reference_type="BADGE",
        reference_id=badge_key,
        title=f"Unlocked badge: {badge_name}",
        details={"badge_key": badge_key, "description": description},
        occurred_at=occurred_at,
    )


def award_engagement_xp(
    db: Session,
    *,
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    xp_amount: int,
    source_title: str,
    reference_type: str,
    reference_id: str,
    occurred_at: datetime | None = None,
) -> EmployeeGamificationProfile:
    """Award engagement XP and update daily streak (kept separate from competency scores)."""
    now = occurred_at or datetime.now(timezone.utc)
    activity_day: date = now.date()
    profile = _get_or_create_gamification_profile(db, org_id, user_id)

    if profile.last_activity_date is None:
        profile.current_streak_days = 1
    elif profile.last_activity_date == activity_day:
        pass
    elif profile.last_activity_date == activity_day - timedelta(days=1):
        profile.current_streak_days += 1
    else:
        profile.current_streak_days = 1

    profile.longest_streak_days = max(
        profile.longest_streak_days, profile.current_streak_days
    )
    profile.last_activity_date = activity_day

    if xp_amount > 0:
        profile.xp_total += xp_amount
        profile.level = 1 + (profile.xp_total // 250)
        record_employee_activity(
            db,
            organization_id=org_id,
            user_id=user_id,
            activity_type="XP_EARNED",
            reference_type=reference_type,
            reference_id=reference_id,
            title=f"Earned {xp_amount} XP ({source_title})",
            details={"xp": xp_amount, "xp_total": profile.xp_total, "level": profile.level},
            occurred_at=now,
        )

    if profile.current_streak_days >= 3:
        _unlock_badge_if_missing(
            db,
            org_id=org_id,
            user_id=user_id,
            badge_key="streak_3_days",
            badge_name="3-Day Learning Streak",
            description="Completed learning activities on 3 consecutive days.",
            occurred_at=now,
        )
    if profile.current_streak_days >= 7:
        _unlock_badge_if_missing(
            db,
            org_id=org_id,
            user_id=user_id,
            badge_key="streak_7_days",
            badge_name="7-Day Mastery Streak",
            description="Sustained daily AI learning across 7 consecutive days.",
            occurred_at=now,
        )
    if profile.xp_total >= 1000:
        _unlock_badge_if_missing(
            db,
            org_id=org_id,
            user_id=user_id,
            badge_key="xp_1000",
            badge_name="1,000 XP Vanguard",
            description="Accumulated 1,000+ engagement XP across lessons, quizzes, and drills.",
            occurred_at=now,
        )

    return profile


def create_assessment(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    *,
    title: str,
    description: str | None,
    passing_score: float,
    questions: list[dict[str, Any]],
    category: str = "COMPREHENSIVE",
    difficulty: str = "STANDARD",
    estimated_minutes: int = 15,
    cover_image_url: str | None = None,
    record_audit: bool = True,
) -> Assessment:
    """Create an organization assessment with competency-mapped questions."""
    if not questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An assessment must contain at least one question.",
        )

    assessment = Assessment(
        organization_id=org_id,
        title=title.strip(),
        description=description.strip() if description else None,
        category=category.strip().upper(),
        difficulty=difficulty.strip().upper(),
        estimated_minutes=estimated_minutes,
        cover_image_url=cover_image_url,
        passing_score=passing_score,
        is_active=True,
        created_by=actor.id,
    )
    db.add(assessment)
    db.flush()

    for idx, q in enumerate(questions):
        comp_key = validate_competency_key(q["competency_key"])
        q_type = str(q.get("question_type") or "mcq").lower()
        raw_options = q.get("options") or []
        options = [opt.strip() for opt in raw_options if opt and opt.strip()]
        if q_type != "typing" and len(options) < 2:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Each choice question must have at least 2 options.",
            )
        correct_idx = int(q.get("correct_option_index", 0))
        if options and (correct_idx < 0 or correct_idx >= len(options)):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="correct_option_index is out of bounds for question options.",
            )
        db.add(
            AssessmentQuestion(
                organization_id=org_id,
                assessment_id=assessment.id,
                competency_key=comp_key,
                question_type=str(q.get("question_type") or "mcq").lower(),
                prompt_text=q["prompt_text"].strip(),
                options_json=options,
                correct_option_index=correct_idx,
                metadata_json=q.get("metadata"),
                explanation=q.get("explanation"),
                image_url=q.get("image_url"),
                max_score=float(q.get("max_score", 10.0)),
                order_index=idx,
            )
        )

    if record_audit:
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="ASSESSMENT_CREATED",
                target_type="ASSESSMENT",
                target_id=str(assessment.id),
                description=f"Created assessment '{assessment.title}' with {len(questions)} questions.",
            )
        )
    db.commit()
    db.refresh(assessment)
    return assessment


def list_org_assessments(db: Session, org_id: uuid.UUID) -> list[Assessment]:
    """List assessments belonging strictly to org_id."""
    return list(
        db.scalars(
            select(Assessment)
            .options(selectinload(Assessment.questions))
            .where(Assessment.organization_id == org_id)
            .order_by(Assessment.created_at.desc())
        ).all()
    )


def assign_assessment_to_users(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    assessment_id: uuid.UUID,
    user_ids: list[uuid.UUID],
    *,
    due_at: datetime | None = None,
    record_audit: bool = True,
) -> int:
    """Assign an assessment to target users within org_id."""
    assessment = db.scalar(
        select(Assessment).where(
            Assessment.id == assessment_id, Assessment.organization_id == org_id
        )
    )
    if assessment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found."
        )

    targets = list(
        db.scalars(
            select(User).where(
                User.organization_id == org_id,
                User.id.in_(user_ids),
                User.role != UserRole.SUPERADMIN.value,
            )
        ).all()
    )
    if len(targets) != len(set(user_ids)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more selected users do not belong to your organization.",
        )

    assigned_count = 0
    for target in targets:
        existing = db.scalar(
            select(AssessmentAssignment).where(
                AssessmentAssignment.assessment_id == assessment.id,
                AssessmentAssignment.user_id == target.id,
            )
        )
        if existing is None:
            db.add(
                AssessmentAssignment(
                    organization_id=org_id,
                    assessment_id=assessment.id,
                    user_id=target.id,
                    assigned_by=actor.id,
                    status="ASSIGNED",
                    due_at=due_at,
                )
            )
            assigned_count += 1

    if record_audit:
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="ASSESSMENT_ASSIGNED",
                target_type="ASSESSMENT",
                target_id=str(assessment.id),
                description=f"Assigned assessment '{assessment.title}' to {assigned_count} users.",
            )
        )
    db.commit()
    return assigned_count


def create_training_module(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    *,
    title: str,
    description: str | None,
    competency_key: str,
    estimated_minutes: int,
    xp_reward: int,
    level: str = "INTERMEDIATE",
    thumbnail_url: str | None = None,
    video_url: str | None = None,
    video_duration_seconds: int = 300,
    lessons: list[dict[str, Any]] | None = None,
    quiz_questions: list[dict[str, Any]] | None = None,
    record_audit: bool = True,
) -> TrainingModule:
    """Create a training module scoped to org_id."""
    comp_key = validate_competency_key(competency_key)
    module = TrainingModule(
        organization_id=org_id,
        title=title.strip(),
        description=description.strip() if description else None,
        competency_key=comp_key,
        level=level.strip().upper(),
        thumbnail_url=thumbnail_url,
        video_url=video_url,
        video_duration_seconds=video_duration_seconds,
        lessons_json=lessons,
        quiz_json=quiz_questions,
        estimated_minutes=estimated_minutes,
        xp_reward=xp_reward,
        is_active=True,
        created_by=actor.id,
    )
    db.add(module)
    db.flush()
    if record_audit:
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="TRAINING_MODULE_CREATED",
                target_type="TRAINING_MODULE",
                target_id=str(module.id),
                description=f"Created training module '{module.title}'.",
            )
        )
    db.commit()
    db.refresh(module)
    return module


def list_org_training_modules(db: Session, org_id: uuid.UUID) -> list[TrainingModule]:
    """List training modules belonging strictly to org_id."""
    return list(
        db.scalars(
            select(TrainingModule)
            .where(TrainingModule.organization_id == org_id)
            .order_by(TrainingModule.created_at.desc())
        ).all()
    )


def assign_training_module_to_users(
    db: Session,
    actor: User,
    org_id: uuid.UUID,
    module_id: uuid.UUID,
    user_ids: list[uuid.UUID],
    *,
    record_audit: bool = True,
) -> int:
    """Assign a training module to target users inside org_id and log activity."""
    module = db.scalar(
        select(TrainingModule).where(
            TrainingModule.id == module_id,
            TrainingModule.organization_id == org_id,
        )
    )
    if module is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Training module not found."
        )

    targets = list(
        db.scalars(
            select(User).where(
                User.organization_id == org_id,
                User.id.in_(user_ids),
                User.role != UserRole.SUPERADMIN.value,
            )
        ).all()
    )
    if len(targets) != len(set(user_ids)):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="One or more selected users do not belong to your organization.",
        )

    now = datetime.now(timezone.utc)
    assigned_count = 0
    for target in targets:
        existing = db.scalar(
            select(ModuleAssignment).where(
                ModuleAssignment.module_id == module.id,
                ModuleAssignment.user_id == target.id,
            )
        )
        if existing is None:
            assignment = ModuleAssignment(
                organization_id=org_id,
                module_id=module.id,
                user_id=target.id,
                assigned_by=actor.id,
                status="ASSIGNED",
                progress_percent=0.0,
            )
            db.add(assignment)
            db.flush()
            record_employee_activity(
                db,
                organization_id=org_id,
                user_id=target.id,
                activity_type="MODULE_ASSIGNED",
                reference_type="MODULE",
                reference_id=str(module.id),
                title=f"Assigned module: {module.title}",
                details={"competency_key": module.competency_key},
                occurred_at=now,
            )
            assigned_count += 1

    if record_audit:
        db.add(
            AuditLog(
                organization_id=org_id,
                actor_user_id=actor.id,
                action="TRAINING_MODULE_ASSIGNED",
                target_type="TRAINING_MODULE",
                target_id=str(module.id),
                description=f"Assigned training module '{module.title}' to {assigned_count} users.",
            )
        )
    db.commit()
    return assigned_count


def _ensure_org_starter_curriculum_if_empty(db: Session, user: User) -> None:
    """Lazily load starter curriculum & assignments when an org has zero courses & assessments."""
    total_assessments = int(
        db.scalar(
            select(func.count(Assessment.id)).where(
                Assessment.organization_id == user.organization_id
            )
        )
        or 0
    )
    total_modules = int(
        db.scalar(
            select(func.count(TrainingModule.id)).where(
                TrainingModule.organization_id == user.organization_id
            )
        )
        or 0
    )
    if total_assessments == 0 and total_modules == 0:
        from app.services.seed_service import seed_organization_curriculum

        seed_organization_curriculum(
            db,
            org_id=user.organization_id,
            actor=user,
            assign_to_employees=True,
        )


def _public_question_metadata(
    q_type: str, metadata: dict[str, Any] | None
) -> dict[str, Any]:
    """Strip grading keys/answers from question metadata before returning to learners."""
    meta = metadata or {}
    out: dict[str, Any] = {}
    if meta.get("snippet"):
        out["snippet"] = meta["snippet"]
    if meta.get("placeholder"):
        out["placeholder"] = meta["placeholder"]
    if q_type == "typing":
        out["min_length"] = int(meta.get("min_length", 20))
    if q_type == "multi_select":
        expected = meta.get("correct_indices") or []
        if expected:
            out["expected_count"] = len(expected)
    return out


def _evaluate_question_answer(
    *,
    q_type: str,
    options: list[str],
    correct_idx: int,
    metadata: dict[str, Any] | None,
    max_score: float,
    selected_idx: int | None,
    selected_indices: list[int] | None,
    text_answer: str | None,
) -> tuple[bool, float, dict[str, Any] | None, int]:
    """Grade mcq, multi_select, or typing rubric questions deterministically."""
    q_kind = (q_type or "mcq").lower()
    meta = metadata or {}

    if q_kind == "typing":
        text = (text_answer or "").strip()
        min_len = int(meta.get("min_length", 20))
        rubric_groups: list[dict[str, Any]] = meta.get("rubric_groups") or []
        forbidden: list[str] = meta.get("forbidden_patterns") or []
        lowered = text.lower()

        forbidden_hits = [pat for pat in forbidden if pat.lower() in lowered]
        matched: list[str] = []
        missing: list[str] = []

        if len(text) < min_len:
            missing.append(f"Write a full response (at least {min_len} characters).")
            return (
                False,
                0.0,
                {
                    "matched_criteria": [],
                    "missing_criteria": missing,
                    "forbidden_hits": forbidden_hits,
                },
                0,
            )

        for grp in rubric_groups:
            label = str(grp.get("label") or "Key concept")
            kws = [str(k).lower() for k in (grp.get("keywords") or [])]
            if any(k in lowered for k in kws):
                matched.append(label)
            else:
                missing.append(label)

        if forbidden_hits:
            return (
                False,
                0.0,
                {
                    "matched_criteria": matched,
                    "missing_criteria": missing,
                    "forbidden_hits": [
                        f"Remove exposed or unverified string: {h}" for h in forbidden_hits
                    ],
                },
                0,
            )

        total_groups = len(rubric_groups)
        if total_groups == 0:
            return True, float(max_score), {"matched_criteria": ["Response submitted"], "missing_criteria": [], "forbidden_hits": []}, 0

        min_hits = min(int(meta.get("min_hits", 2)), total_groups)
        ratio = len(matched) / total_groups
        if len(matched) >= min_hits:
            awarded = round(float(max_score) * ratio, 2)
            return (
                True,
                awarded,
                {
                    "matched_criteria": matched,
                    "missing_criteria": missing,
                    "forbidden_hits": [],
                },
                0,
            )
        partial = round(float(max_score) * ratio * 0.5, 2) if matched else 0.0
        return (
            False,
            partial,
            {
                "matched_criteria": matched,
                "missing_criteria": missing,
                "forbidden_hits": [],
            },
            0,
        )

    if q_kind == "multi_select":
        raw_picked = selected_indices if selected_indices is not None else ([selected_idx] if selected_idx is not None else [])
        if not raw_picked:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please select at least one option for multi-select questions.",
            )
        for idx_val in raw_picked:
            if idx_val < 0 or idx_val >= len(options):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Selected option is out of bounds.",
                )
        picked = set(raw_picked)
        expected = set(meta.get("correct_indices") or [correct_idx])
        right_hits = len(picked & expected)
        wrong_hits = len(picked - expected)
        is_exact = picked == expected
        if is_exact:
            ratio = 1.0
        else:
            ratio = max(0.0, (right_hits - 0.5 * wrong_hits) / max(len(expected), 1))
        awarded = round(float(max_score) * ratio, 2)
        feedback = {
            "matched_criteria": [f"{right_hits} of {len(expected)} target item(s) spotted"]
            if right_hits
            else [],
            "missing_criteria": [
                f"Expected {len(expected)} correct item(s); avoid wrong choices ({wrong_hits} extra picked)."
            ]
            if not is_exact
            else [],
            "forbidden_hits": [],
        }
        return is_exact, awarded, feedback, next(iter(picked), 0)

    if selected_idx is None or selected_idx < 0 or selected_idx >= len(options):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Selected answer option is out of bounds.",
        )
    is_correct = selected_idx == correct_idx
    return is_correct, (float(max_score) if is_correct else 0.0), None, selected_idx


def list_employee_assessments(db: Session, user: User) -> list[dict[str, Any]]:
    """List assessments assigned to the current employee (or seed starter org catalog if empty)."""
    _ensure_org_starter_curriculum_if_empty(db, user)
    assignments = list(
        db.scalars(
            select(AssessmentAssignment)
            .options(
                selectinload(AssessmentAssignment.assessment).selectinload(
                    Assessment.questions
                )
            )
            .where(
                AssessmentAssignment.organization_id == user.organization_id,
                AssessmentAssignment.user_id == user.id,
            )
            .order_by(AssessmentAssignment.assigned_at.desc())
        ).all()
    )

    items: list[dict[str, Any]] = []
    for a in assignments:
        attempts = list(
            db.scalars(
                select(AssessmentAttempt)
                .where(
                    AssessmentAttempt.organization_id == user.organization_id,
                    AssessmentAttempt.assessment_id == a.assessment_id,
                    AssessmentAttempt.user_id == user.id,
                )
                .order_by(AssessmentAttempt.attempt_number.desc())
            ).all()
        )
        submitted = [att for att in attempts if att.status == "SUBMITTED"]
        latest_score = submitted[0].total_score if submitted else None
        items.append(
            {
                "assignment_id": a.id,
                "assessment_id": a.assessment.id,
                "title": a.assessment.title,
                "description": a.assessment.description,
                "category": a.assessment.category,
                "difficulty": a.assessment.difficulty,
                "estimated_minutes": a.assessment.estimated_minutes,
                "cover_image_url": a.assessment.cover_image_url,
                "passing_score": a.assessment.passing_score,
                "question_count": len(a.assessment.questions),
                "status": a.status,
                "attempts_count": len(submitted),
                "latest_score": latest_score,
                "latest_attempt_id": submitted[0].id if submitted else None,
                "due_at": a.due_at,
                "questions": [
                    {
                        "id": q.id,
                        "competency_key": q.competency_key,
                        "competency_label": COMPETENCY_MAP[q.competency_key].label
                        if q.competency_key in COMPETENCY_MAP
                        else q.competency_key,
                        "question_type": q.question_type or "mcq",
                        "prompt_text": q.prompt_text,
                        "options": q.options_json or [],
                        "metadata": _public_question_metadata(
                            q.question_type or "mcq", q.metadata_json
                        ),
                        "image_url": q.image_url,
                        "max_score": q.max_score,
                    }
                    for q in a.assessment.questions
                ],
            }
        )
    return items


def start_assessment_attempt(
    db: Session, user: User, assessment_id: uuid.UUID
) -> AssessmentAttempt:
    """Start a new assessment attempt (or retake) and record structured activity."""
    assignment = db.scalar(
        select(AssessmentAssignment).where(
            AssessmentAssignment.organization_id == user.organization_id,
            AssessmentAssignment.assessment_id == assessment_id,
            AssessmentAssignment.user_id == user.id,
        )
    )
    assessment = db.scalar(
        select(Assessment)
        .options(selectinload(Assessment.questions))
        .where(
            Assessment.id == assessment_id,
            Assessment.organization_id == user.organization_id,
            Assessment.is_active.is_(True),
        )
    )
    if assessment is None or assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Assigned assessment not found.",
        )

    existing_count = (
        db.scalar(
            select(func.count(AssessmentAttempt.id)).where(
                AssessmentAttempt.organization_id == user.organization_id,
                AssessmentAttempt.assessment_id == assessment.id,
                AssessmentAttempt.user_id == user.id,
            )
        )
        or 0
    )

    now = datetime.now(timezone.utc)
    attempt = AssessmentAttempt(
        organization_id=user.organization_id,
        assessment_id=assessment.id,
        user_id=user.id,
        attempt_number=existing_count + 1,
        status="STARTED",
        started_at=now,
    )
    db.add(attempt)
    db.flush()

    if assignment.status == "ASSIGNED":
        assignment.status = "IN_PROGRESS"

    activity_type = "ASSESSMENT_RETAKEN" if attempt.attempt_number > 1 else "ASSESSMENT_STARTED"
    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type=activity_type,
        reference_type="ASSESSMENT",
        reference_id=str(assessment.id),
        title=(
            f"Retook assessment: {assessment.title} (Attempt #{attempt.attempt_number})"
            if attempt.attempt_number > 1
            else f"Started assessment: {assessment.title}"
        ),
        details={"attempt_id": str(attempt.id), "attempt_number": attempt.attempt_number},
        occurred_at=now,
    )
    db.commit()
    db.refresh(attempt)
    return attempt


def submit_assessment_attempt(
    db: Session,
    user: User,
    attempt_id: uuid.UUID,
    answers: list[dict[str, Any]],
) -> AssessmentAttempt:
    """Grade an attempt, save responses, compute snapshot & recommendations, and log activities."""
    attempt = db.scalar(
        select(AssessmentAttempt)
        .options(
            selectinload(AssessmentAttempt.assessment).selectinload(
                Assessment.questions
            )
        )
        .where(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.organization_id == user.organization_id,
            AssessmentAttempt.user_id == user.id,
        )
    )
    if attempt is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Assessment attempt not found."
        )
    if attempt.status == "SUBMITTED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment attempt has already been submitted.",
        )

    questions_by_id = {q.id: q for q in attempt.assessment.questions}
    if not questions_by_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Assessment has no questions.",
        )

    answers_by_qid: dict[uuid.UUID, dict[str, Any]] = {}
    for ans in answers:
        qid = ans["question_id"]
        if qid not in questions_by_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Answer references a question outside this assessment.",
            )
        answers_by_qid[qid] = ans

    if len(answers_by_qid) != len(questions_by_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="All assessment questions must be answered before submission.",
        )

    now = datetime.now(timezone.utc)
    total_awarded = 0.0
    total_max = 0.0
    comp_totals: dict[str, list[float]] = {}

    for qid, question in questions_by_id.items():
        ans_item = answers_by_qid[qid]
        q_kind = (question.question_type or "mcq").lower()
        is_correct, awarded, feedback, normalized_idx = _evaluate_question_answer(
            q_type=q_kind,
            options=question.options_json or [],
            correct_idx=question.correct_option_index,
            metadata=question.metadata_json,
            max_score=float(question.max_score),
            selected_idx=ans_item.get("selected_option_index"),
            selected_indices=ans_item.get("selected_indices"),
            text_answer=ans_item.get("text_answer"),
        )
        max_pts = float(question.max_score)
        total_awarded += awarded
        total_max += max_pts

        bucket = comp_totals.setdefault(question.competency_key, [0.0, 0.0])
        bucket[0] += awarded
        bucket[1] += max_pts

        resp = AssessmentResponse(
            organization_id=user.organization_id,
            attempt_id=attempt.id,
            question_id=question.id,
            user_id=user.id,
            competency_key=question.competency_key,
            selected_option_index=normalized_idx,
            selected_indices_json=ans_item.get("selected_indices"),
            response_text=(ans_item.get("text_answer") or "").strip() or None,
            feedback_json=feedback,
            is_correct=is_correct,
            score_awarded=awarded,
            max_score=max_pts,
            answered_at=now,
        )
        db.add(resp)
        db.flush()

        record_employee_activity(
            db,
            organization_id=user.organization_id,
            user_id=user.id,
            activity_type="QUESTION_RESPONDED",
            reference_type="QUESTION",
            reference_id=str(question.id),
            title=f"Answered {COMPETENCY_MAP[question.competency_key].label} question",
            details={
                "attempt_id": str(attempt.id),
                "is_correct": is_correct,
                "score_awarded": awarded,
                "max_score": max_pts,
            },
            occurred_at=now,
        )

    attempt_total_score = round((total_awarded / total_max) * 100.0, 2) if total_max > 0 else 0.0
    attempt_comp_scores = {
        key: round((vals[0] / vals[1]) * 100.0, 2) if vals[1] > 0 else 0.0
        for key, vals in comp_totals.items()
    }

    attempt.status = "SUBMITTED"
    attempt.total_score = attempt_total_score
    attempt.competency_scores_json = attempt_comp_scores
    attempt.submitted_at = now

    assignment = db.scalar(
        select(AssessmentAssignment).where(
            AssessmentAssignment.organization_id == user.organization_id,
            AssessmentAssignment.assessment_id == attempt.assessment_id,
            AssessmentAssignment.user_id == user.id,
        )
    )
    if assignment is not None:
        assignment.status = "COMPLETED"

    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="ASSESSMENT_SUBMITTED",
        reference_type="ATTEMPT",
        reference_id=str(attempt.id),
        title=f"Submitted {attempt.assessment.title} ({attempt_total_score}%)",
        details={
            "assessment_id": str(attempt.assessment_id),
            "attempt_number": attempt.attempt_number,
            "total_score": attempt_total_score,
        },
        occurred_at=now,
    )

    # Recompute cumulative employee competency scores across all submitted responses.
    db.flush()
    all_responses = list(
        db.scalars(
            select(AssessmentResponse).where(
                AssessmentResponse.organization_id == user.organization_id,
                AssessmentResponse.user_id == user.id,
            )
        ).all()
    )
    cum_totals: dict[str, list[float]] = {}
    for r in all_responses:
        b = cum_totals.setdefault(r.competency_key, [0.0, 0.0])
        b[0] += r.score_awarded
        b[1] += r.max_score

    cumulative_comp_scores = {
        key: round((vals[0] / vals[1]) * 100.0, 2)
        for key, vals in cum_totals.items()
        if vals[1] > 0
    }
    velmiq_score = (
        round(sum(cumulative_comp_scores.values()) / len(cumulative_comp_scores), 2)
        if cumulative_comp_scores
        else 0.0
    )

    prev_snapshot = db.scalar(
        select(EmployeeSkillSnapshot)
        .where(
            EmployeeSkillSnapshot.organization_id == user.organization_id,
            EmployeeSkillSnapshot.user_id == user.id,
        )
        .order_by(EmployeeSkillSnapshot.recorded_at.desc())
        .limit(1)
    )
    submitted_count = (
        db.scalar(
            select(func.count(AssessmentAttempt.id)).where(
                AssessmentAttempt.organization_id == user.organization_id,
                AssessmentAttempt.user_id == user.id,
                AssessmentAttempt.status == "SUBMITTED",
            )
        )
        or 1
    )

    snapshot = EmployeeSkillSnapshot(
        organization_id=user.organization_id,
        user_id=user.id,
        attempt_id=attempt.id,
        velmiq_score=velmiq_score,
        competency_scores_json=cumulative_comp_scores,
        assessment_count=submitted_count,
        recorded_at=now,
    )
    db.add(snapshot)

    prev_score = prev_snapshot.velmiq_score if prev_snapshot else None
    delta = round(velmiq_score - prev_score, 2) if prev_score is not None else None
    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="SKILL_SCORE_CHANGED",
        reference_type="ATTEMPT",
        reference_id=str(attempt.id),
        title=f"Velmiq Score updated to {velmiq_score}%",
        details={
            "previous_score": prev_score,
            "new_score": velmiq_score,
            "delta": delta,
        },
        occurred_at=now,
    )

    # Generate data-driven recommendations for competencies below 80% and resolve those >= 80%.
    for comp_key, comp_score in cumulative_comp_scores.items():
        if comp_score < 80.0:
            existing_rec = db.scalar(
                select(LearningRecommendation).where(
                    LearningRecommendation.organization_id == user.organization_id,
                    LearningRecommendation.user_id == user.id,
                    LearningRecommendation.competency_key == comp_key,
                    LearningRecommendation.status.in_(["OPEN", "IN_PROGRESS"]),
                )
            )
            if existing_rec is None:
                matching_module = db.scalar(
                    select(TrainingModule)
                    .where(
                        TrainingModule.organization_id == user.organization_id,
                        TrainingModule.competency_key == comp_key,
                        TrainingModule.is_active.is_(True),
                    )
                    .limit(1)
                )
                priority = "HIGH" if comp_score < 55.0 else "MEDIUM"
                comp_label = COMPETENCY_MAP[comp_key].label
                rec = LearningRecommendation(
                    organization_id=user.organization_id,
                    user_id=user.id,
                    competency_key=comp_key,
                    recommended_module_id=matching_module.id if matching_module else None,
                    reason=(
                        f"{comp_label} scored {comp_score}% (target >= 75%). "
                        "Watch the video lesson and pass the Skill Mastery Test."
                    ),
                    priority=priority,
                    status="OPEN",
                )
                db.add(rec)
                db.flush()
                record_employee_activity(
                    db,
                    organization_id=user.organization_id,
                    user_id=user.id,
                    activity_type="RECOMMENDATION_CREATED",
                    reference_type="RECOMMENDATION",
                    reference_id=str(rec.id),
                    title=f"Recommended focus on {comp_label}",
                    details={"competency_key": comp_key, "score": comp_score, "priority": priority},
                    occurred_at=now,
                )
        else:
            open_recs = list(
                db.scalars(
                    select(LearningRecommendation).where(
                        LearningRecommendation.organization_id == user.organization_id,
                        LearningRecommendation.user_id == user.id,
                        LearningRecommendation.competency_key == comp_key,
                        LearningRecommendation.status.in_(["OPEN", "IN_PROGRESS"]),
                    )
                ).all()
            )
            for r in open_recs:
                r.status = "COMPLETED"

    # Engagement XP + badges (separate from competence score).
    award_engagement_xp(
        db,
        org_id=user.organization_id,
        user_id=user.id,
        xp_amount=50,
        source_title=attempt.assessment.title,
        reference_type="ATTEMPT",
        reference_id=str(attempt.id),
        occurred_at=now,
    )
    _unlock_badge_if_missing(
        db,
        org_id=user.organization_id,
        user_id=user.id,
        badge_key="first_assessment",
        badge_name="First Assessment Completed",
        description="Submitted your first AI skills assessment.",
        occurred_at=now,
    )
    if attempt_total_score >= 80.0:
        _unlock_badge_if_missing(
            db,
            org_id=user.organization_id,
            user_id=user.id,
            badge_key="high_competency_85",
            badge_name="Velmiq Certified (80%+)",
            description="Passed an AI Certification or Diagnostic Exam with 80% or higher.",
            occurred_at=now,
        )

    db.commit()
    db.refresh(attempt)
    return attempt


def list_employee_modules(db: Session, user: User) -> list[ModuleAssignment]:
    """List training module assignments for the current employee."""
    _ensure_org_starter_curriculum_if_empty(db, user)
    return list(
        db.scalars(
            select(ModuleAssignment)
            .options(selectinload(ModuleAssignment.module))
            .where(
                ModuleAssignment.organization_id == user.organization_id,
                ModuleAssignment.user_id == user.id,
            )
            .order_by(ModuleAssignment.assigned_at.desc())
        ).all()
    )


def start_module_assignment(
    db: Session, user: User, assignment_id: uuid.UUID
) -> ModuleAssignment:
    """Mark an assigned training module as IN_PROGRESS and log LESSON_STARTED."""
    assignment = db.scalar(
        select(ModuleAssignment)
        .options(selectinload(ModuleAssignment.module))
        .where(
            ModuleAssignment.id == assignment_id,
            ModuleAssignment.organization_id == user.organization_id,
            ModuleAssignment.user_id == user.id,
        )
    )
    if assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Training module assignment not found.",
        )

    now = datetime.now(timezone.utc)
    if assignment.status == "ASSIGNED":
        assignment.status = "IN_PROGRESS"
        assignment.progress_percent = max(assignment.progress_percent, 25.0)
        assignment.started_at = now
        record_employee_activity(
            db,
            organization_id=user.organization_id,
            user_id=user.id,
            activity_type="LESSON_STARTED",
            reference_type="MODULE",
            reference_id=str(assignment.module_id),
            title=f"Started module: {assignment.module.title}",
            details={"competency_key": assignment.module.competency_key},
            occurred_at=now,
        )
        db.commit()
        db.refresh(assignment)

    return assignment


def complete_module_assignment(
    db: Session, user: User, assignment_id: uuid.UUID
) -> ModuleAssignment:
    """Mark an assigned training module as COMPLETED, award XP, and update recommendations."""
    assignment = db.scalar(
        select(ModuleAssignment)
        .options(selectinload(ModuleAssignment.module))
        .where(
            ModuleAssignment.id == assignment_id,
            ModuleAssignment.organization_id == user.organization_id,
            ModuleAssignment.user_id == user.id,
        )
    )
    if assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Training module assignment not found.",
        )

    if assignment.status == "COMPLETED":
        return assignment

    now = datetime.now(timezone.utc)
    if assignment.started_at is None:
        assignment.started_at = now
        record_employee_activity(
            db,
            organization_id=user.organization_id,
            user_id=user.id,
            activity_type="LESSON_STARTED",
            reference_type="MODULE",
            reference_id=str(assignment.module_id),
            title=f"Started module: {assignment.module.title}",
            details={"competency_key": assignment.module.competency_key},
            occurred_at=now,
        )

    assignment.status = "COMPLETED"
    assignment.progress_percent = 100.0
    assignment.completed_at = now

    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="LESSON_COMPLETED",
        reference_type="MODULE",
        reference_id=str(assignment.module_id),
        title=f"Completed lesson: {assignment.module.title}",
        details={"competency_key": assignment.module.competency_key},
        occurred_at=now,
    )
    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="MODULE_COMPLETED",
        reference_type="MODULE",
        reference_id=str(assignment.module_id),
        title=f"Completed module: {assignment.module.title}",
        details={"competency_key": assignment.module.competency_key},
        occurred_at=now,
    )

    # Mark matching open recommendations for this competency as completed.
    open_recs = list(
        db.scalars(
            select(LearningRecommendation).where(
                LearningRecommendation.organization_id == user.organization_id,
                LearningRecommendation.user_id == user.id,
                LearningRecommendation.competency_key == assignment.module.competency_key,
                LearningRecommendation.status.in_(["OPEN", "IN_PROGRESS"]),
            )
        ).all()
    )
    for rec in open_recs:
        rec.status = "COMPLETED"
        record_employee_activity(
            db,
            organization_id=user.organization_id,
            user_id=user.id,
            activity_type="RECOMMENDATION_ACTED",
            reference_type="RECOMMENDATION",
            reference_id=str(rec.id),
            title=f"Completed recommended training for {COMPETENCY_MAP[rec.competency_key].label}",
            details={"status": "COMPLETED"},
            occurred_at=now,
        )

    award_engagement_xp(
        db,
        org_id=user.organization_id,
        user_id=user.id,
        xp_amount=assignment.module.xp_reward,
        source_title=assignment.module.title,
        reference_type="MODULE",
        reference_id=str(assignment.module_id),
        occurred_at=now,
    )
    _unlock_badge_if_missing(
        db,
        org_id=user.organization_id,
        user_id=user.id,
        badge_key="first_module",
        badge_name="Continuous Learner",
        description="Completed your first assigned AI training module.",
        occurred_at=now,
    )

    completed_assignments = list(
        db.scalars(
            select(ModuleAssignment)
            .options(selectinload(ModuleAssignment.module))
            .where(
                ModuleAssignment.organization_id == user.organization_id,
                ModuleAssignment.user_id == user.id,
                ModuleAssignment.status == "COMPLETED",
            )
        ).all()
    )
    if len(completed_assignments) >= 4:
        _unlock_badge_if_missing(
            db,
            org_id=user.organization_id,
            user_id=user.id,
            badge_key="modules_4_master",
            badge_name="Curriculum Builder",
            description="Completed 4 or more training modules across core competencies.",
            occurred_at=now,
        )
    completed_comp_keys = {
        a.module.competency_key
        for a in completed_assignments
        if a.module is not None
    }
    if COMPETENCY_KEYS.issubset(completed_comp_keys):
        _unlock_badge_if_missing(
            db,
            org_id=user.organization_id,
            user_id=user.id,
            badge_key="modules_all_8",
            badge_name="AI Academy Graduate",
            description="Completed training modules covering all 8 AI competencies.",
            occurred_at=now,
        )

    db.commit()
    db.refresh(assignment)
    return assignment


def complete_module_lesson(
    db: Session, user: User, assignment_id: uuid.UUID, lesson_id: str
) -> ModuleAssignment:
    """Mark an individual lesson inside a training module as completed and advance progress."""
    assignment = db.scalar(
        select(ModuleAssignment)
        .options(selectinload(ModuleAssignment.module))
        .where(
            ModuleAssignment.id == assignment_id,
            ModuleAssignment.organization_id == user.organization_id,
            ModuleAssignment.user_id == user.id,
        )
    )
    if assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Training module assignment not found.",
        )

    lessons = assignment.module.lessons_json or []
    lesson_match = next((item for item in lessons if item.get("id") == lesson_id), None)
    if lessons and lesson_match is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Lesson not found inside this module.",
        )

    now = datetime.now(timezone.utc)
    if assignment.started_at is None:
        assignment.started_at = now
        record_employee_activity(
            db,
            organization_id=user.organization_id,
            user_id=user.id,
            activity_type="LESSON_STARTED",
            reference_type="MODULE",
            reference_id=str(assignment.module_id),
            title=f"Started module: {assignment.module.title}",
            details={"competency_key": assignment.module.competency_key},
            occurred_at=now,
        )

    if assignment.status == "ASSIGNED":
        assignment.status = "IN_PROGRESS"

    completed_ids = list(assignment.completed_lessons_json or [])
    newly_completed = lesson_id not in completed_ids
    if newly_completed:
        completed_ids.append(lesson_id)
        assignment.completed_lessons_json = completed_ids
        lesson_title = (
            lesson_match.get("title") if lesson_match else f"Lesson {lesson_id}"
        )
        record_employee_activity(
            db,
            organization_id=user.organization_id,
            user_id=user.id,
            activity_type="LESSON_COMPLETED",
            reference_type="MODULE",
            reference_id=str(assignment.module_id),
            title=f"Completed lesson: {lesson_title} ({assignment.module.title})",
            details={
                "lesson_id": lesson_id,
                "competency_key": assignment.module.competency_key,
            },
            occurred_at=now,
        )
        award_engagement_xp(
            db,
            org_id=user.organization_id,
            user_id=user.id,
            xp_amount=15,
            source_title=lesson_title,
            reference_type="LESSON",
            reference_id=f"{assignment.module_id}:{lesson_id}",
            occurred_at=now,
        )

    total_lessons = len(lessons) or 1
    has_quiz = bool(assignment.module.quiz_json)
    max_lesson_pct = 80.0 if has_quiz else 100.0
    computed_pct = round(
        min(len(completed_ids) / total_lessons, 1.0) * max_lesson_pct, 1
    )
    if assignment.status != "COMPLETED":
        assignment.progress_percent = max(assignment.progress_percent, computed_pct)

    db.commit()
    db.refresh(assignment)
    return assignment


def submit_module_quiz(
    db: Session,
    user: User,
    assignment_id: uuid.UUID,
    answers: list[dict[str, Any]],
) -> dict[str, Any]:
    """Grade an in-module knowledge check quiz and auto-complete module if passed (>=60%)."""
    assignment = db.scalar(
        select(ModuleAssignment)
        .options(selectinload(ModuleAssignment.module))
        .where(
            ModuleAssignment.id == assignment_id,
            ModuleAssignment.organization_id == user.organization_id,
            ModuleAssignment.user_id == user.id,
        )
    )
    if assignment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Training module assignment not found.",
        )

    quiz_questions = assignment.module.quiz_json or []
    if not quiz_questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This module does not define a knowledge-check quiz.",
        )

    ans_map = {str(a["question_id"]): a for a in answers}
    total_awarded = 0.0
    total_max = 0.0
    correct_count = 0
    reviews: list[dict[str, Any]] = []

    for q in quiz_questions:
        qid = str(q["id"])
        if qid not in ans_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Please answer every quiz question before submitting.",
            )
        ans_item = ans_map[qid]
        q_kind = str(q.get("type") or "mcq").lower()
        q_meta = q.get("metadata") or {}
        is_correct, awarded, feedback, normalized_idx = _evaluate_question_answer(
            q_type=q_kind,
            options=q.get("options") or [],
            correct_idx=int(q.get("correct_index", 0)),
            metadata=q_meta,
            max_score=10.0,
            selected_idx=ans_item.get("selected_index"),
            selected_indices=ans_item.get("selected_indices"),
            text_answer=ans_item.get("text_answer"),
        )
        total_awarded += awarded
        total_max += 10.0
        if is_correct:
            correct_count += 1
        reviews.append(
            {
                "question_id": qid,
                "type": q_kind,
                "prompt": q["prompt"],
                "snippet": q_meta.get("snippet"),
                "options": q.get("options") or [],
                "selected_index": normalized_idx,
                "selected_indices": ans_item.get("selected_indices"),
                "text_answer": (ans_item.get("text_answer") or "").strip() or None,
                "correct_index": int(q.get("correct_index", 0)),
                "correct_indices": q_meta.get("correct_indices"),
                "sample_answer": q_meta.get("sample_answer"),
                "feedback": feedback,
                "is_correct": is_correct,
                "explanation": q.get("explanation"),
            }
        )

    score = round((total_awarded / total_max) * 100.0, 1) if total_max > 0 else 0.0
    passed = score >= 60.0
    assignment.quiz_score = max(assignment.quiz_score or 0.0, score)

    if passed and assignment.status != "COMPLETED":
        # Ensure all lessons show complete alongside quiz mastery.
        lessons = assignment.module.lessons_json or []
        if lessons:
            assignment.completed_lessons_json = [
                str(item["id"]) for item in lessons if item.get("id")
            ]
        complete_module_assignment(db, user, assignment.id)
        db.refresh(assignment)
    else:
        db.commit()
        db.refresh(assignment)

    return {
        "assignment_id": assignment.id,
        "module_id": assignment.module_id,
        "score": score,
        "correct_count": correct_count,
        "total_count": len(quiz_questions),
        "passed": passed,
        "module_status": assignment.status,
        "progress_percent": assignment.progress_percent,
        "reviews": reviews,
    }


def get_assessment_attempt_review(
    db: Session, user: User, attempt_id: uuid.UUID
) -> dict[str, Any]:
    """Return full submitted assessment review with per-question correctness and explanations."""
    attempt = db.scalar(
        select(AssessmentAttempt)
        .options(
            selectinload(AssessmentAttempt.assessment).selectinload(
                Assessment.questions
            ),
            selectinload(AssessmentAttempt.responses),
        )
        .where(
            AssessmentAttempt.id == attempt_id,
            AssessmentAttempt.organization_id == user.organization_id,
            AssessmentAttempt.user_id == user.id,
            AssessmentAttempt.status == "SUBMITTED",
        )
    )
    if attempt is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Submitted assessment attempt not found.",
        )

    resp_by_qid = {r.question_id: r for r in attempt.responses}
    question_reviews = []
    for q in attempt.assessment.questions:
        resp = resp_by_qid.get(q.id)
        q_meta = q.metadata_json or {}
        question_reviews.append(
            {
                "question_id": q.id,
                "competency_key": q.competency_key,
                "competency_label": COMPETENCY_MAP[q.competency_key].label
                if q.competency_key in COMPETENCY_MAP
                else q.competency_key,
                "question_type": q.question_type or "mcq",
                "prompt_text": q.prompt_text,
                "snippet": q_meta.get("snippet"),
                "options": q.options_json or [],
                "selected_option_index": resp.selected_option_index if resp else None,
                "selected_indices": resp.selected_indices_json if resp else None,
                "text_answer": resp.response_text if resp else None,
                "correct_option_index": q.correct_option_index,
                "correct_indices": q_meta.get("correct_indices"),
                "sample_answer": q_meta.get("sample_answer"),
                "feedback": resp.feedback_json if resp else None,
                "is_correct": resp.is_correct if resp else False,
                "score_awarded": resp.score_awarded if resp else 0.0,
                "max_score": q.max_score,
                "explanation": q.explanation,
                "image_url": q.image_url,
            }
        )

    org = db.scalar(
        select(Organization).where(Organization.id == user.organization_id)
    )
    score_val = float(attempt.total_score or 0.0)
    cert_earned = score_val >= 80.0 and score_val >= float(attempt.assessment.passing_score or 80.0)
    return {
        "attempt_id": attempt.id,
        "status": attempt.status,
        "assessment_id": attempt.assessment_id,
        "assessment_title": attempt.assessment.title,
        "passing_score": attempt.assessment.passing_score,
        "passed": score_val >= attempt.assessment.passing_score,
        "certificate_earned": cert_earned,
        "certificate_id": f"VLM-{str(attempt.id)[:8].upper()}" if cert_earned else None,
        "recipient_name": user.full_name,
        "organization_name": org.name if org else "Velmiq",
        "attempt_number": attempt.attempt_number,
        "total_score": attempt.total_score,
        "competency_scores": attempt.competency_scores_json or {},
        "submitted_at": attempt.submitted_at,
        "question_reviews": question_reviews,
    }


def record_game_attempt(
    db: Session,
    user: User,
    *,
    game_key: str,
    game_title: str,
    competency_key: str,
    correct_count: int,
    total_count: int,
) -> GameAttempt:
    """Record a completed skill game attempt and engagement XP (not competency proof)."""
    comp_key = validate_competency_key(competency_key)
    if total_count <= 0 or correct_count < 0 or correct_count > total_count:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid game score counts.",
        )

    now = datetime.now(timezone.utc)
    accuracy = round((correct_count / total_count) * 100.0, 2)
    xp_earned = 25 if accuracy >= 60.0 else 10

    attempt = GameAttempt(
        organization_id=user.organization_id,
        user_id=user.id,
        game_key=game_key.strip(),
        game_title=game_title.strip(),
        competency_key=comp_key,
        status="COMPLETED",
        score=accuracy,
        accuracy_percent=accuracy,
        correct_count=correct_count,
        total_count=total_count,
        xp_earned=xp_earned,
        started_at=now,
        completed_at=now,
    )
    db.add(attempt)
    db.flush()

    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="GAME_STARTED",
        reference_type="GAME",
        reference_id=str(attempt.id),
        title=f"Started game: {attempt.game_title}",
        details={"game_key": attempt.game_key, "competency_key": comp_key},
        occurred_at=now,
    )
    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="GAME_COMPLETED",
        reference_type="GAME",
        reference_id=str(attempt.id),
        title=f"Completed game: {attempt.game_title} ({accuracy}% accuracy)",
        details={
            "game_key": attempt.game_key,
            "accuracy_percent": accuracy,
            "correct_count": correct_count,
            "total_count": total_count,
        },
        occurred_at=now,
    )

    award_engagement_xp(
        db,
        org_id=user.organization_id,
        user_id=user.id,
        xp_amount=xp_earned,
        source_title=attempt.game_title,
        reference_type="GAME",
        reference_id=str(attempt.id),
        occurred_at=now,
    )
    _unlock_badge_if_missing(
        db,
        org_id=user.organization_id,
        user_id=user.id,
        badge_key="first_game",
        badge_name="Practice Challenger",
        description="Completed your first AI skill practice game.",
        occurred_at=now,
    )
    if accuracy == 100.0:
        _unlock_badge_if_missing(
            db,
            org_id=user.organization_id,
            user_id=user.id,
            badge_key="game_perfect_100",
            badge_name="Flawless Precision",
            description="Achieved 100% accuracy in an interactive practice drill.",
            occurred_at=now,
        )

    db.commit()
    db.refresh(attempt)
    return attempt


def get_org_gamification_leaderboard(
    db: Session, org_id: uuid.UUID, current_user: User
) -> list[dict[str, Any]]:
    """Return engagement XP leaderboard for active users in the organization."""
    profiles = list(
        db.scalars(
            select(EmployeeGamificationProfile).where(
                EmployeeGamificationProfile.organization_id == org_id
            )
        ).all()
    )
    profile_by_uid = {p.user_id: p for p in profiles}

    users = list(
        db.scalars(
            select(User).where(
                User.organization_id == org_id,
                User.role == UserRole.EMPLOYEE.value,
                User.status == "ACTIVE",
            )
        ).all()
    )

    badges = list(
        db.scalars(
            select(EmployeeBadge).where(EmployeeBadge.organization_id == org_id)
        ).all()
    )
    badge_counts: dict[uuid.UUID, int] = {}
    for b in badges:
        badge_counts[b.user_id] = badge_counts.get(b.user_id, 0) + 1

    completed_mods = list(
        db.scalars(
            select(ModuleAssignment).where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.status == "COMPLETED",
            )
        ).all()
    )
    mod_counts: dict[uuid.UUID, int] = {}
    for m in completed_mods:
        mod_counts[m.user_id] = mod_counts.get(m.user_id, 0) + 1

    rows = []
    for u in users:
        prof = profile_by_uid.get(u.id)
        xp_total = prof.xp_total if prof else 0
        level_meta = get_level_metadata(xp_total)
        rows.append(
            {
                "user_id": u.id,
                "full_name": u.full_name,
                "designation": u.designation or u.role.replace("_", " ").title(),
                "xp_total": xp_total,
                "level": level_meta["level"],
                "level_title": level_meta["level_title"],
                "current_streak_days": prof.current_streak_days if prof else 0,
                "longest_streak_days": prof.longest_streak_days if prof else 0,
                "badges_count": badge_counts.get(u.id, 0),
                "modules_completed": mod_counts.get(u.id, 0),
                "is_current_user": u.id == current_user.id,
            }
        )

    rows.sort(
        key=lambda r: (
            r["xp_total"],
            r["modules_completed"],
            r["badges_count"],
            r["current_streak_days"],
        ),
        reverse=True,
    )
    for idx, row in enumerate(rows, start=1):
        row["rank"] = idx
    return rows


def update_recommendation_status(
    db: Session, user: User, recommendation_id: uuid.UUID, new_status: str
) -> LearningRecommendation:
    """Record an employee action on a learning recommendation."""
    allowed = {"IN_PROGRESS", "COMPLETED", "DISMISSED"}
    normalized = new_status.strip().upper()
    if normalized not in allowed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid recommendation status.",
        )

    rec = db.scalar(
        select(LearningRecommendation).where(
            LearningRecommendation.id == recommendation_id,
            LearningRecommendation.organization_id == user.organization_id,
            LearningRecommendation.user_id == user.id,
        )
    )
    if rec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recommendation not found.",
        )

    rec.status = normalized
    now = datetime.now(timezone.utc)
    record_employee_activity(
        db,
        organization_id=user.organization_id,
        user_id=user.id,
        activity_type="RECOMMENDATION_ACTED",
        reference_type="RECOMMENDATION",
        reference_id=str(rec.id),
        title=f"Updated recommendation for {COMPETENCY_MAP[rec.competency_key].label} to {normalized}",
        details={"status": normalized},
        occurred_at=now,
    )
    db.commit()
    db.refresh(rec)
    return rec
