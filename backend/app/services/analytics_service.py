"""Centralized, reusable analytics engine powering all Velmiq dashboards."""

import csv
from datetime import date, datetime, time, timezone
import io
from typing import Any
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Assessment,
    AssessmentAssignment,
    AssessmentAttempt,
    AssessmentResponse,
    AuditLog,
    Department,
    EmployeeActivity,
    EmployeeBadge,
    EmployeeGamificationProfile,
    EmployeeSkillSnapshot,
    GameAttempt,
    LearningRecommendation,
    ModuleAssignment,
    Organization,
    OrganizationStatus,
    TrainingModule,
    User,
    UserRole,
    UserStatus,
)
from app.services.auth_service import as_utc
from app.services.learning_service import (
    BADGE_CATALOG,
    COMPETENCIES,
    COMPETENCY_MAP,
    get_competency_label_map,
    get_level_metadata,
    get_org_competency_catalog,
)

_METRIC_DEFINITIONS: dict[str, str] = {
    "competency_score": (
        "Percentage of points earned across submitted assessment questions mapped to "
        "that competency within the selected date range: (sum(score_awarded) / sum(max_score)) * 100."
    ),
    "velmiq_score": (
        "Arithmetic mean of the employee's assessed competency scores (0-100). "
        "Null when the employee has no submitted assessments."
    ),
    "assessment_status": (
        "UNASSESSED (0 submitted assessments), INSUFFICIENT_DATA (1+ assessments but fewer than 4 "
        "competencies assessed), or ASSESSED (4+ competencies assessed)."
    ),
    "organization_and_department_averages": (
        "Mean of valid assessed employee Velmiq Scores only. Unassessed employees are excluded "
        "from score averages and counted separately."
    ),
    "engagement_metrics": (
        "XP, levels, streaks, and game accuracy track learning engagement only and never "
        "inflate Velmiq or competency scores."
    ),
}


def _date_bounds(
    start_date: date | None, end_date: date | None
) -> tuple[datetime | None, datetime | None]:
    start_dt = (
        datetime.combine(start_date, time.min, tzinfo=timezone.utc)
        if start_date
        else None
    )
    end_dt = (
        datetime.combine(end_date, time.max, tzinfo=timezone.utc)
        if end_date
        else None
    )
    return start_dt, end_dt


def _sanitize_csv_cell(value: Any) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@"):
        return "'" + text
    return text


def _compute_user_competency_core(
    db: Session,
    *,
    org_id: uuid.UUID,
    user_id: uuid.UUID,
    start_dt: datetime | None,
    end_dt: datetime | None,
) -> dict[str, Any]:
    """Compute core competency scores, assessment status, and counts for a single user."""
    attempt_stmt = (
        select(AssessmentAttempt)
        .options(selectinload(AssessmentAttempt.assessment))
        .where(
            AssessmentAttempt.organization_id == org_id,
            AssessmentAttempt.user_id == user_id,
            AssessmentAttempt.status == "SUBMITTED",
        )
    )
    if start_dt is not None:
        attempt_stmt = attempt_stmt.where(AssessmentAttempt.submitted_at >= start_dt)
    if end_dt is not None:
        attempt_stmt = attempt_stmt.where(AssessmentAttempt.submitted_at <= end_dt)

    attempts = list(
        db.scalars(attempt_stmt.order_by(AssessmentAttempt.submitted_at.desc())).all()
    )

    org_comps = get_org_competency_catalog(db, org_id)

    if not attempts:
        empty_competencies = [
            {
                "key": comp["key"],
                "label": comp["label"],
                "description": comp.get("description") or "",
                "category": comp.get("category") or "GENERAL",
                "is_custom": bool(comp.get("is_custom", False)),
                "score": None,
                "assessed": False,
                "questions_answered": 0,
            }
            for comp in org_comps
        ]
        return {
            "attempts": [],
            "submitted_attempts": 0,
            "assessed_competencies_count": 0,
            "assessment_status": "UNASSESSED",
            "velmiq_score": None,
            "competencies": empty_competencies,
            "competency_map": {c["key"]: None for c in org_comps},
        }

    attempt_ids = [a.id for a in attempts]
    responses = list(
        db.scalars(
            select(AssessmentResponse).where(
                AssessmentResponse.organization_id == org_id,
                AssessmentResponse.user_id == user_id,
                AssessmentResponse.attempt_id.in_(attempt_ids),
            )
        ).all()
    )

    buckets: dict[str, list[float]] = {}
    q_counts: dict[str, int] = {}
    for resp in responses:
        b = buckets.setdefault(resp.competency_key, [0.0, 0.0])
        b[0] += resp.score_awarded
        b[1] += resp.max_score
        q_counts[resp.competency_key] = q_counts.get(resp.competency_key, 0) + 1

    competency_items: list[dict[str, Any]] = []
    competency_map: dict[str, float | None] = {}
    assessed_scores: list[float] = []
    known_keys = {c["key"] for c in org_comps}

    for comp in org_comps:
        ckey = comp["key"]
        if ckey in buckets and buckets[ckey][1] > 0:
            score = round((buckets[ckey][0] / buckets[ckey][1]) * 100.0, 2)
            assessed_scores.append(score)
            competency_items.append(
                {
                    "key": ckey,
                    "label": comp["label"],
                    "description": comp.get("description") or "",
                    "category": comp.get("category") or "GENERAL",
                    "is_custom": bool(comp.get("is_custom", False)),
                    "score": score,
                    "assessed": True,
                    "questions_answered": q_counts.get(ckey, 0),
                }
            )
            competency_map[ckey] = score
        else:
            competency_items.append(
                {
                    "key": ckey,
                    "label": comp["label"],
                    "description": comp.get("description") or "",
                    "category": comp.get("category") or "GENERAL",
                    "is_custom": bool(comp.get("is_custom", False)),
                    "score": None,
                    "assessed": False,
                    "questions_answered": 0,
                }
            )
            competency_map[ckey] = None

    for extra_key, vals in buckets.items():
        if extra_key not in known_keys and vals[1] > 0:
            score = round((vals[0] / vals[1]) * 100.0, 2)
            assessed_scores.append(score)
            competency_items.append(
                {
                    "key": extra_key,
                    "label": extra_key.replace("_", " ").title(),
                    "description": "",
                    "category": "CUSTOM",
                    "is_custom": True,
                    "score": score,
                    "assessed": True,
                    "questions_answered": q_counts.get(extra_key, 0),
                }
            )
            competency_map[extra_key] = score

    assessed_count = len(assessed_scores)
    velmiq_score = (
        round(sum(assessed_scores) / assessed_count, 2) if assessed_count > 0 else None
    )
    if assessed_count == 0:
        assessment_status = "UNASSESSED"
    elif assessed_count < 4:
        assessment_status = "INSUFFICIENT_DATA"
    else:
        assessment_status = "ASSESSED"

    return {
        "attempts": attempts,
        "submitted_attempts": len(attempts),
        "assessed_competencies_count": assessed_count,
        "assessment_status": assessment_status,
        "velmiq_score": velmiq_score,
        "competencies": competency_items,
        "competency_map": competency_map,
    }


def get_employee_analytics(
    db: Session,
    *,
    org_id: uuid.UUID,
    target_user: User,
    start_date: date | None = None,
    end_date: date | None = None,
) -> dict[str, Any]:
    """Return complete personal learning, score, history, and engagement analytics for one user."""
    start_dt, end_dt = _date_bounds(start_date, end_date)
    core = _compute_user_competency_core(
        db,
        org_id=org_id,
        user_id=target_user.id,
        start_dt=start_dt,
        end_dt=end_dt,
    )

    assessed_comps = [c for c in core["competencies"] if c["assessed"]]
    strengths = sorted(
        [c for c in assessed_comps if c["score"] >= 75.0],
        key=lambda c: c["score"],
        reverse=True,
    )[:4]
    weaknesses = sorted(
        [c for c in assessed_comps if c["score"] < 70.0],
        key=lambda c: c["score"],
    )

    # Historical performance snapshots.
    snap_stmt = select(EmployeeSkillSnapshot).where(
        EmployeeSkillSnapshot.organization_id == org_id,
        EmployeeSkillSnapshot.user_id == target_user.id,
    )
    if start_dt is not None:
        snap_stmt = snap_stmt.where(EmployeeSkillSnapshot.recorded_at >= start_dt)
    if end_dt is not None:
        snap_stmt = snap_stmt.where(EmployeeSkillSnapshot.recorded_at <= end_dt)
    snapshots = list(
        db.scalars(snap_stmt.order_by(EmployeeSkillSnapshot.recorded_at.asc())).all()
    )
    score_improvement_delta = (
        round(snapshots[-1].velmiq_score - snapshots[0].velmiq_score, 2)
        if len(snapshots) >= 2
        else None
    )

    # Game attempts.
    game_stmt = select(GameAttempt).where(
        GameAttempt.organization_id == org_id,
        GameAttempt.user_id == target_user.id,
    )
    if start_dt is not None:
        game_stmt = game_stmt.where(GameAttempt.started_at >= start_dt)
    if end_dt is not None:
        game_stmt = game_stmt.where(GameAttempt.started_at <= end_dt)
    games = list(db.scalars(game_stmt.order_by(GameAttempt.started_at.desc())).all())
    completed_games = [g for g in games if g.accuracy_percent is not None]
    avg_game_accuracy = (
        round(
            sum(g.accuracy_percent for g in completed_games) / len(completed_games), 2
        )
        if completed_games
        else None
    )

    # Module progress.
    module_assignments = list(
        db.scalars(
            select(ModuleAssignment)
            .options(selectinload(ModuleAssignment.module))
            .where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.user_id == target_user.id,
            )
            .order_by(ModuleAssignment.assigned_at.desc())
        ).all()
    )
    completed_modules = sum(1 for m in module_assignments if m.status == "COMPLETED")

    # Gamification (XP, levels, badges, streaks).
    gamification = db.scalar(
        select(EmployeeGamificationProfile).where(
            EmployeeGamificationProfile.organization_id == org_id,
            EmployeeGamificationProfile.user_id == target_user.id,
        )
    )
    badges = list(
        db.scalars(
            select(EmployeeBadge)
            .where(
                EmployeeBadge.organization_id == org_id,
                EmployeeBadge.user_id == target_user.id,
            )
            .order_by(EmployeeBadge.unlocked_at.desc())
        ).all()
    )

    # Recommendations.
    recommendations = list(
        db.scalars(
            select(LearningRecommendation)
            .options(
                selectinload(LearningRecommendation.module),
                selectinload(LearningRecommendation.assessment),
            )
            .where(
                LearningRecommendation.organization_id == org_id,
                LearningRecommendation.user_id == target_user.id,
            )
            .order_by(LearningRecommendation.created_at.desc())
        ).all()
    )
    label_map = get_competency_label_map(db, org_id)

    # Recent activity timeline.
    act_stmt = select(EmployeeActivity).where(
        EmployeeActivity.organization_id == org_id,
        EmployeeActivity.user_id == target_user.id,
    )
    if start_dt is not None:
        act_stmt = act_stmt.where(EmployeeActivity.occurred_at >= start_dt)
    if end_dt is not None:
        act_stmt = act_stmt.where(EmployeeActivity.occurred_at <= end_dt)
    activities = list(
        db.scalars(act_stmt.order_by(EmployeeActivity.occurred_at.desc()).limit(40)).all()
    )

    xp_total_val = gamification.xp_total if gamification else 0
    level_meta = get_level_metadata(xp_total_val)
    unlocked_by_key = {b.badge_key: b for b in badges}
    badge_catalog = [
        {
            "badge_key": bdef.key,
            "badge_name": bdef.name,
            "description": bdef.description,
            "tier": bdef.tier,
            "criteria": bdef.criteria,
            "unlocked": bdef.key in unlocked_by_key,
            "unlocked_at": (
                unlocked_by_key[bdef.key].unlocked_at
                if bdef.key in unlocked_by_key
                else None
            ),
        }
        for bdef in BADGE_CATALOG
    ]

    dept_name = target_user.department.name if target_user.department else None

    return {
        "employee": {
            "id": target_user.id,
            "full_name": target_user.full_name,
            "email": target_user.email,
            "employee_id": target_user.employee_id,
            "department_id": target_user.department_id,
            "department_name": dept_name,
            "designation": target_user.designation,
        },
        "velmiq_score": core["velmiq_score"],
        "assessment_status": core["assessment_status"],
        "assessed_competencies_count": core["assessed_competencies_count"],
        "submitted_assessments_count": core["submitted_attempts"],
        "score_improvement_delta": score_improvement_delta,
        "competencies": core["competencies"],
        "strengths": [
            {"key": c["key"], "label": c["label"], "score": c["score"]}
            for c in strengths
        ],
        "weaknesses": [
            {"key": c["key"], "label": c["label"], "score": c["score"]}
            for c in weaknesses
        ],
        "assessment_history": [
            {
                "attempt_id": a.id,
                "assessment_id": a.assessment_id,
                "assessment_title": a.assessment.title if a.assessment else "Assessment",
                "attempt_number": a.attempt_number,
                "total_score": a.total_score,
                "competency_scores": a.competency_scores_json or {},
                "submitted_at": a.submitted_at,
            }
            for a in core["attempts"]
        ],
        "game_summary": {
            "total_attempts": len(games),
            "average_accuracy": avg_game_accuracy,
            "recent_attempts": [
                {
                    "id": g.id,
                    "game_key": g.game_key,
                    "game_title": g.game_title,
                    "competency_key": g.competency_key,
                    "competency_label": label_map.get(
                        g.competency_key, g.competency_key
                    ),
                    "accuracy_percent": g.accuracy_percent,
                    "correct_count": g.correct_count,
                    "total_count": g.total_count,
                    "xp_earned": g.xp_earned,
                    "completed_at": g.completed_at,
                }
                for g in games[:15]
            ],
        },
        "module_progress": {
            "assigned_count": len(module_assignments),
            "completed_count": completed_modules,
            "in_progress_count": sum(
                1 for m in module_assignments if m.status == "IN_PROGRESS"
            ),
            "completion_rate": (
                round((completed_modules / len(module_assignments)) * 100.0, 2)
                if module_assignments
                else None
            ),
            "items": [
                {
                    "assignment_id": m.id,
                    "module_id": m.module_id,
                    "title": m.module.title if m.module else "Module",
                    "competency_key": m.module.competency_key if m.module else "",
                    "status": m.status,
                    "progress_percent": m.progress_percent,
                    "completed_at": m.completed_at,
                }
                for m in module_assignments
            ],
        },
        "gamification": {
            "xp_total": xp_total_val,
            "level": level_meta["level"],
            "level_title": level_meta["level_title"],
            "xp_in_level": level_meta["xp_in_level"],
            "xp_for_next_level": level_meta["xp_for_next_level"],
            "xp_to_next_level": level_meta["xp_to_next_level"],
            "level_progress_percent": level_meta["level_progress_percent"],
            "current_streak_days": (
                gamification.current_streak_days if gamification else 0
            ),
            "longest_streak_days": (
                gamification.longest_streak_days if gamification else 0
            ),
            "badges": [
                {
                    "badge_key": b.badge_key,
                    "badge_name": b.badge_name,
                    "description": b.description,
                    "unlocked_at": b.unlocked_at,
                }
                for b in badges
            ],
            "badge_catalog": badge_catalog,
        },
        "latest_ai_analysis": next(
            (a.ai_analysis_json for a in core["attempts"] if a.ai_analysis_json),
            None,
        ),
        "recommendations": [
            {
                "id": r.id,
                "competency_key": r.competency_key,
                "competency_label": label_map.get(
                    r.competency_key, r.competency_key
                ),
                "recommended_module_id": r.recommended_module_id,
                "recommended_module_title": (
                    r.module.title if r.module else None
                ),
                "recommended_assessment_id": r.recommended_assessment_id,
                "recommended_assessment_title": (
                    r.assessment.title if r.assessment else None
                ),
                "reason": r.reason,
                "ai_summary": r.ai_summary,
                "ai_provider": r.ai_provider,
                "priority": r.priority,
                "status": r.status,
                "created_at": r.created_at,
            }
            for r in recommendations
        ],
        "historical_trend": [
            {
                "recorded_at": s.recorded_at,
                "velmiq_score": s.velmiq_score,
                "assessment_count": s.assessment_count,
            }
            for s in snapshots
        ],
        "recent_activities": [
            {
                "id": act.id,
                "activity_type": act.activity_type,
                "reference_type": act.reference_type,
                "reference_id": act.reference_id,
                "title": act.title,
                "details": act.details_json,
                "occurred_at": act.occurred_at,
            }
            for act in activities
        ],
        "metric_definitions": _METRIC_DEFINITIONS,
    }


def _compute_training_effectiveness(
    db: Session,
    *,
    org_id: uuid.UUID,
    user_ids: list[uuid.UUID],
) -> dict[str, Any]:
    """Measure observed pre- vs post-training Velmiq Score change without fabricating data."""
    if not user_ids:
        return {
            "evaluated_employees": 0,
            "average_score_delta": None,
            "status": "INSUFFICIENT_DATA",
            "note": "No employees in scope.",
        }

    completed_assignments = list(
        db.scalars(
            select(ModuleAssignment).where(
                ModuleAssignment.organization_id == org_id,
                ModuleAssignment.user_id.in_(user_ids),
                ModuleAssignment.status == "COMPLETED",
                ModuleAssignment.completed_at.is_not(None),
            )
        ).all()
    )
    if not completed_assignments:
        return {
            "evaluated_employees": 0,
            "average_score_delta": None,
            "status": "INSUFFICIENT_DATA",
            "note": "No completed training modules recorded yet.",
        }

    first_completion_by_user: dict[uuid.UUID, datetime] = {}
    for item in completed_assignments:
        comp_dt = as_utc(item.completed_at)
        existing = first_completion_by_user.get(item.user_id)
        if existing is None or comp_dt < existing:
            first_completion_by_user[item.user_id] = comp_dt

    deltas: list[float] = []
    for uid, completed_at in first_completion_by_user.items():
        snaps = list(
            db.scalars(
                select(EmployeeSkillSnapshot)
                .where(
                    EmployeeSkillSnapshot.organization_id == org_id,
                    EmployeeSkillSnapshot.user_id == uid,
                )
                .order_by(EmployeeSkillSnapshot.recorded_at.asc())
            ).all()
        )
        before = [s for s in snaps if as_utc(s.recorded_at) <= completed_at]
        after = [s for s in snaps if as_utc(s.recorded_at) > completed_at]
        if before and after:
            deltas.append(after[-1].velmiq_score - before[-1].velmiq_score)

    if not deltas:
        return {
            "evaluated_employees": 0,
            "average_score_delta": None,
            "status": "INSUFFICIENT_DATA",
            "note": "Requires both pre-training and post-training assessment results.",
        }

    return {
        "evaluated_employees": len(deltas),
        "average_score_delta": round(sum(deltas) / len(deltas), 2),
        "status": "AVAILABLE",
        "note": (
            f"Observed post-training Velmiq Score change across {len(deltas)} "
            "employee(s) with pre- and post-training assessments."
        ),
    }


def get_organization_analytics(
    db: Session,
    *,
    org: Organization,
    department_id: uuid.UUID | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    include_individual_details: bool = True,
) -> dict[str, Any]:
    """Compute organization/department/executive intelligence from real database records."""
    start_dt, end_dt = _date_bounds(start_date, end_date)

    if department_id is not None:
        dept = db.scalar(
            select(Department).where(
                Department.id == department_id, Department.organization_id == org.id
            )
        )
        if dept is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Department not found.",
            )

    emp_stmt = (
        select(User)
        .options(selectinload(User.department))
        .where(
            User.organization_id == org.id,
            User.role == UserRole.EMPLOYEE.value,
            User.status == UserStatus.ACTIVE.value,
        )
        .order_by(User.full_name.asc())
    )
    if department_id is not None:
        emp_stmt = emp_stmt.where(User.department_id == department_id)
    employees = list(db.scalars(emp_stmt).all())
    employee_ids = [e.id for e in employees]

    departments_stmt = select(Department).where(Department.organization_id == org.id)
    if department_id is not None:
        departments_stmt = departments_stmt.where(Department.id == department_id)
    departments = list(
        db.scalars(departments_stmt.order_by(Department.name.asc())).all()
    )

    # Active learners = employees with >= 1 activity in window.
    active_learner_ids: set[uuid.UUID] = set()
    if employee_ids:
        act_user_stmt = select(EmployeeActivity.user_id).where(
            EmployeeActivity.organization_id == org.id,
            EmployeeActivity.user_id.in_(employee_ids),
        )
        if start_dt is not None:
            act_user_stmt = act_user_stmt.where(EmployeeActivity.occurred_at >= start_dt)
        if end_dt is not None:
            act_user_stmt = act_user_stmt.where(EmployeeActivity.occurred_at <= end_dt)
        active_learner_ids = set(db.scalars(act_user_stmt.distinct()).all())

    # Module & assessment assignment rates.
    mod_assigns = (
        list(
            db.scalars(
                select(ModuleAssignment).where(
                    ModuleAssignment.organization_id == org.id,
                    ModuleAssignment.user_id.in_(employee_ids),
                )
            ).all()
        )
        if employee_ids
        else []
    )
    mod_by_user: dict[uuid.UUID, list[ModuleAssignment]] = {}
    for m in mod_assigns:
        mod_by_user.setdefault(m.user_id, []).append(m)

    assess_assigns = (
        list(
            db.scalars(
                select(AssessmentAssignment).where(
                    AssessmentAssignment.organization_id == org.id,
                    AssessmentAssignment.user_id.in_(employee_ids),
                )
            ).all()
        )
        if employee_ids
        else []
    )

    # Game accuracy across scope.
    game_stmt = select(GameAttempt).where(GameAttempt.organization_id == org.id)
    if employee_ids:
        game_stmt = game_stmt.where(GameAttempt.user_id.in_(employee_ids))
    else:
        game_stmt = game_stmt.where(GameAttempt.id.is_(None))
    if start_dt is not None:
        game_stmt = game_stmt.where(GameAttempt.started_at >= start_dt)
    if end_dt is not None:
        game_stmt = game_stmt.where(GameAttempt.started_at <= end_dt)
    games = list(db.scalars(game_stmt).all())
    completed_games = [g for g in games if g.accuracy_percent is not None]
    game_accuracy_avg = (
        round(sum(g.accuracy_percent for g in completed_games) / len(completed_games), 2)
        if completed_games
        else None
    )

    # Per-employee computation via single core helper.
    org_comps = get_org_competency_catalog(db, org.id)
    employee_records: list[dict[str, Any]] = []
    comp_score_lists: dict[str, list[float]] = {c["key"]: [] for c in org_comps}
    assessed_velmiq_scores: list[float] = []
    assessed_count = 0
    insufficient_count = 0
    unassessed_count = 0

    for emp in employees:
        core = _compute_user_competency_core(
            db,
            org_id=org.id,
            user_id=emp.id,
            start_dt=start_dt,
            end_dt=end_dt,
        )
        if core["assessment_status"] == "ASSESSED":
            assessed_count += 1
        elif core["assessment_status"] == "INSUFFICIENT_DATA":
            insufficient_count += 1
        else:
            unassessed_count += 1

        if core["velmiq_score"] is not None:
            assessed_velmiq_scores.append(core["velmiq_score"])

        for c_key, c_score in core["competency_map"].items():
            if c_score is not None:
                comp_score_lists.setdefault(c_key, []).append(c_score)

        emp_mods = mod_by_user.get(emp.id, [])
        emp_mods_done = sum(1 for m in emp_mods if m.status == "COMPLETED")
        requires_training = bool(
            core["velmiq_score"] is not None
            and (
                core["velmiq_score"] < 70.0
                or any(
                    v is not None and v < 65.0
                    for v in core["competency_map"].values()
                )
            )
        )

        employee_records.append(
            {
                "user_id": emp.id,
                "full_name": emp.full_name,
                "email": emp.email,
                "employee_id": emp.employee_id,
                "department_id": emp.department_id,
                "department_name": emp.department.name if emp.department else "Unassigned",
                "designation": emp.designation,
                "assessment_status": core["assessment_status"],
                "velmiq_score": core["velmiq_score"],
                "submitted_assessments": core["submitted_attempts"],
                "assessed_competencies_count": core["assessed_competencies_count"],
                "modules_completed": emp_mods_done,
                "modules_assigned": len(emp_mods),
                "requires_training": requires_training,
                "competency_scores": core["competency_map"],
            }
        )

    org_avg_score = (
        round(sum(assessed_velmiq_scores) / len(assessed_velmiq_scores), 2)
        if assessed_velmiq_scores
        else None
    )

    competency_distribution = []
    skill_gaps = []
    for comp in org_comps:
        c_key = comp["key"]
        scores = comp_score_lists.get(c_key, [])
        avg_val = round(sum(scores) / len(scores), 2) if scores else None
        is_gap = avg_val is not None and avg_val < 70.0
        entry = {
            "key": c_key,
            "label": comp["label"],
            "average_score": avg_val,
            "assessed_employees": len(scores),
            "is_skill_gap": is_gap,
        }
        competency_distribution.append(entry)
        if is_gap:
            skill_gaps.append(entry)
    skill_gaps.sort(key=lambda item: item["average_score"])

    # Department comparisons (strictly from valid employee scores).
    dept_comparisons = []
    for dept in departments:
        dept_emps = [r for r in employee_records if r["department_id"] == dept.id]
        dept_valid_scores = [
            r["velmiq_score"] for r in dept_emps if r["velmiq_score"] is not None
        ]
        dept_comp_avgs: dict[str, float | None] = {}
        for comp in org_comps:
            c_key = comp["key"]
            vals = [
                r["competency_scores"].get(c_key)
                for r in dept_emps
                if r["competency_scores"].get(c_key) is not None
            ]
            dept_comp_avgs[c_key] = (
                round(sum(vals) / len(vals), 2) if vals else None
            )

        dept_comparisons.append(
            {
                "department_id": dept.id,
                "department_name": dept.name,
                "total_employees": len(dept_emps),
                "assessed_employees": len(dept_valid_scores),
                "unassessed_employees": len(dept_emps) - len(dept_valid_scores),
                "average_velmiq_score": (
                    round(sum(dept_valid_scores) / len(dept_valid_scores), 2)
                    if dept_valid_scores
                    else None
                ),
                "competency_averages": dept_comp_avgs,
            }
        )

    # Engagement and performance trends grouped by date (day buckets).
    trend_stmt = select(EmployeeActivity).where(
        EmployeeActivity.organization_id == org.id
    )
    if employee_ids:
        trend_stmt = trend_stmt.where(EmployeeActivity.user_id.in_(employee_ids))
    else:
        trend_stmt = trend_stmt.where(EmployeeActivity.id.is_(None))
    if start_dt is not None:
        trend_stmt = trend_stmt.where(EmployeeActivity.occurred_at >= start_dt)
    if end_dt is not None:
        trend_stmt = trend_stmt.where(EmployeeActivity.occurred_at <= end_dt)
    trend_activities = list(
        db.scalars(trend_stmt.order_by(EmployeeActivity.occurred_at.asc())).all()
    )

    daily_buckets: dict[str, dict[str, Any]] = {}
    for act in trend_activities:
        day_str = as_utc(act.occurred_at).date().isoformat()
        b = daily_buckets.setdefault(
            day_str,
            {
                "date": day_str,
                "activity_events": 0,
                "active_users": set(),
                "assessments_submitted": 0,
                "modules_completed": 0,
            },
        )
        b["activity_events"] += 1
        b["active_users"].add(act.user_id)
        if act.activity_type == "ASSESSMENT_SUBMITTED":
            b["assessments_submitted"] += 1
        elif act.activity_type == "MODULE_COMPLETED":
            b["modules_completed"] += 1

    engagement_trends = [
        {
            "date": item["date"],
            "activity_events": item["activity_events"],
            "active_learners": len(item["active_users"]),
            "assessments_submitted": item["assessments_submitted"],
            "modules_completed": item["modules_completed"],
        }
        for item in daily_buckets.values()
    ]

    # Performance improvement over time (average snapshot Velmiq Score per day).
    snap_stmt = select(EmployeeSkillSnapshot).where(
        EmployeeSkillSnapshot.organization_id == org.id
    )
    if employee_ids:
        snap_stmt = snap_stmt.where(EmployeeSkillSnapshot.user_id.in_(employee_ids))
    else:
        snap_stmt = snap_stmt.where(EmployeeSkillSnapshot.id.is_(None))
    if start_dt is not None:
        snap_stmt = snap_stmt.where(EmployeeSkillSnapshot.recorded_at >= start_dt)
    if end_dt is not None:
        snap_stmt = snap_stmt.where(EmployeeSkillSnapshot.recorded_at <= end_dt)
    org_snaps = list(
        db.scalars(snap_stmt.order_by(EmployeeSkillSnapshot.recorded_at.asc())).all()
    )
    snap_buckets: dict[str, list[float]] = {}
    for s in org_snaps:
        day_str = as_utc(s.recorded_at).date().isoformat()
        snap_buckets.setdefault(day_str, []).append(s.velmiq_score)
    performance_trend = [
        {
            "date": day_str,
            "average_velmiq_score": round(sum(vals) / len(vals), 2),
            "sample_count": len(vals),
        }
        for day_str, vals in snap_buckets.items()
    ]

    mod_completed_total = sum(1 for m in mod_assigns if m.status == "COMPLETED")
    assess_completed_total = sum(
        1 for a in assess_assigns if a.status == "COMPLETED"
    )

    if org_avg_score is None:
        maturity_level = "Unmeasured"
    elif org_avg_score >= 80.0:
        maturity_level = "Advanced"
    elif org_avg_score >= 65.0:
        maturity_level = "Developing"
    else:
        maturity_level = "Foundational"

    training_effectiveness = _compute_training_effectiveness(
        db, org_id=org.id, user_ids=employee_ids
    )

    employees_requiring_training = (
        [r for r in employee_records if r["requires_training"]]
        if include_individual_details
        else []
    )
    leaderboard = (
        sorted(
            [r for r in employee_records if r["velmiq_score"] is not None],
            key=lambda r: (r["velmiq_score"], r["submitted_assessments"]),
            reverse=True,
        )[:15]
        if include_individual_details
        else []
    )

    return {
        "organization_id": org.id,
        "organization_name": org.name,
        "organization_code": org.organization_code,
        "privacy_restricted": not include_individual_details,
        "ai_maturity_level": maturity_level,
        "total_employees": len(employees),
        "active_learners": len(active_learner_ids),
        "assessed_employees": assessed_count,
        "insufficient_data_employees": insufficient_count,
        "unassessed_employees": unassessed_count,
        "average_velmiq_score": org_avg_score,
        "module_completion_rate": (
            round((mod_completed_total / len(mod_assigns)) * 100.0, 2)
            if mod_assigns
            else None
        ),
        "assessment_completion_rate": (
            round((assess_completed_total / len(assess_assigns)) * 100.0, 2)
            if assess_assigns
            else None
        ),
        "total_module_completions": mod_completed_total,
        "total_game_attempts": len(games),
        "game_accuracy_average": game_accuracy_avg,
        "training_effectiveness": training_effectiveness,
        "competency_distribution": competency_distribution,
        "skill_gaps": skill_gaps,
        "department_comparisons": dept_comparisons,
        "engagement_trends": engagement_trends,
        "performance_trend": performance_trend,
        "employees_requiring_training_count": sum(
            1 for r in employee_records if r["requires_training"]
        ),
        "employees_requiring_training": employees_requiring_training,
        "leaderboard": leaderboard,
        "employee_summaries": employee_records if include_individual_details else [],
        "metric_definitions": _METRIC_DEFINITIONS,
    }


def list_org_employee_activities(
    db: Session,
    *,
    org_id: uuid.UUID,
    user_id: uuid.UUID | None = None,
    department_id: uuid.UUID | None = None,
    activity_type: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    page: int = 1,
    page_size: int = 25,
) -> tuple[list[dict[str, Any]], int]:
    """Query structured employee activity records with strict tenant scoping and pagination."""
    start_dt, end_dt = _date_bounds(start_date, end_date)
    stmt = (
        select(EmployeeActivity)
        .join(User, EmployeeActivity.user_id == User.id)
        .options(selectinload(EmployeeActivity.user))
        .where(EmployeeActivity.organization_id == org_id)
    )
    count_stmt = (
        select(func.count(EmployeeActivity.id))
        .join(User, EmployeeActivity.user_id == User.id)
        .where(EmployeeActivity.organization_id == org_id)
    )

    if user_id is not None:
        stmt = stmt.where(EmployeeActivity.user_id == user_id)
        count_stmt = count_stmt.where(EmployeeActivity.user_id == user_id)

    if department_id is not None:
        stmt = stmt.where(User.department_id == department_id)
        count_stmt = count_stmt.where(User.department_id == department_id)

    if activity_type and activity_type.strip():
        cleaned = activity_type.strip().upper()
        stmt = stmt.where(EmployeeActivity.activity_type == cleaned)
        count_stmt = count_stmt.where(EmployeeActivity.activity_type == cleaned)

    if start_dt is not None:
        stmt = stmt.where(EmployeeActivity.occurred_at >= start_dt)
        count_stmt = count_stmt.where(EmployeeActivity.occurred_at >= start_dt)
    if end_dt is not None:
        stmt = stmt.where(EmployeeActivity.occurred_at <= end_dt)
        count_stmt = count_stmt.where(EmployeeActivity.occurred_at <= end_dt)

    total = db.scalar(count_stmt) or 0
    rows = list(
        db.scalars(
            stmt.order_by(EmployeeActivity.occurred_at.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        ).all()
    )

    items = [
        {
            "id": row.id,
            "user_id": row.user_id,
            "employee_name": row.user.full_name if row.user else None,
            "employee_email": row.user.email if row.user else None,
            "employee_id": row.user.employee_id if row.user else None,
            "activity_type": row.activity_type,
            "reference_type": row.reference_type,
            "reference_id": row.reference_id,
            "title": row.title,
            "details": row.details_json,
            "occurred_at": row.occurred_at,
        }
        for row in rows
    ]
    return items, total


def export_organization_analytics_csv(
    db: Session,
    *,
    actor: User,
    org: Organization,
    department_id: uuid.UUID | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    include_individual_details: bool = True,
) -> str:
    """Generate a sanitized CSV report and record an audit log entry."""
    analytics = get_organization_analytics(
        db,
        org=org,
        department_id=department_id,
        start_date=start_date,
        end_date=end_date,
        include_individual_details=include_individual_details,
    )

    org_comps = get_org_competency_catalog(db, org.id)
    output = io.StringIO()
    writer = csv.writer(output)

    if include_individual_details:
        headers = [
            "Employee Name",
            "Employee ID",
            "Email",
            "Department",
            "Assessment Status",
            "Velmiq Score",
            "Submitted Assessments",
            "Modules Completed",
            "Requires Training",
            *[c["label"] for c in org_comps],
        ]
        writer.writerow(headers)
        for emp in analytics["employee_summaries"]:
            writer.writerow(
                [
                    _sanitize_csv_cell(emp["full_name"]),
                    _sanitize_csv_cell(emp["employee_id"]),
                    _sanitize_csv_cell(emp["email"]),
                    _sanitize_csv_cell(emp["department_name"]),
                    _sanitize_csv_cell(emp["assessment_status"]),
                    _sanitize_csv_cell(
                        emp["velmiq_score"] if emp["velmiq_score"] is not None else "Unassessed"
                    ),
                    emp["submitted_assessments"],
                    emp["modules_completed"],
                    "Yes" if emp["requires_training"] else "No",
                    *[
                        _sanitize_csv_cell(
                            emp["competency_scores"].get(c["key"])
                            if emp["competency_scores"].get(c["key"]) is not None
                            else "N/A"
                        )
                        for c in org_comps
                    ],
                ]
            )
    else:
        writer.writerow(
            [
                "Department",
                "Total Employees",
                "Assessed Employees",
                "Unassessed Employees",
                "Average Velmiq Score",
                *[c["label"] for c in org_comps],
            ]
        )
        for dept in analytics["department_comparisons"]:
            writer.writerow(
                [
                    _sanitize_csv_cell(dept["department_name"]),
                    dept["total_employees"],
                    dept["assessed_employees"],
                    dept["unassessed_employees"],
                    _sanitize_csv_cell(
                        dept["average_velmiq_score"]
                        if dept["average_velmiq_score"] is not None
                        else "Insufficient Data"
                    ),
                    *[
                        _sanitize_csv_cell(
                            dept["competency_averages"].get(c["key"])
                            if dept["competency_averages"].get(c["key"]) is not None
                            else "N/A"
                        )
                        for c in org_comps
                    ],
                ]
            )

    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=actor.id,
            action="ANALYTICS_REPORT_EXPORTED",
            target_type="REPORT",
            target_id=str(org.id),
            description=f"Exported {'employee' if include_individual_details else 'aggregate'} analytics report.",
            metadata_json={
                "department_id": str(department_id) if department_id else None,
                "include_individual_details": include_individual_details,
            },
        )
    )
    db.commit()
    return output.getvalue()


def get_superadmin_platform_analytics(db: Session) -> dict[str, Any]:
    """Compute aggregated platform-wide AI intelligence for Superadmin without individual PII."""
    orgs = list(
        db.scalars(select(Organization).order_by(Organization.name.asc())).all()
    )
    total_submitted_assessments = (
        db.scalar(
            select(func.count(AssessmentAttempt.id)).where(
                AssessmentAttempt.status == "SUBMITTED"
            )
        )
        or 0
    )
    total_module_completions = (
        db.scalar(
            select(func.count(ModuleAssignment.id)).where(
                ModuleAssignment.status == "COMPLETED"
            )
        )
        or 0
    )
    total_game_attempts = db.scalar(select(func.count(GameAttempt.id))) or 0

    org_summaries: list[dict[str, Any]] = []
    all_valid_org_scores: list[float] = []
    total_active_learners = 0

    for org in orgs:
        org_data = get_organization_analytics(
            db, org=org, include_individual_details=False
        )
        total_active_learners += org_data["active_learners"]
        if org_data["average_velmiq_score"] is not None:
            all_valid_org_scores.append(org_data["average_velmiq_score"])
        org_summaries.append(
            {
                "organization_id": org.id,
                "organization_name": org.name,
                "organization_code": org.organization_code,
                "status": org.status,
                "total_employees": org_data["total_employees"],
                "active_learners": org_data["active_learners"],
                "assessed_employees": org_data["assessed_employees"]
                + org_data["insufficient_data_employees"],
                "average_velmiq_score": org_data["average_velmiq_score"],
                "ai_maturity_level": org_data["ai_maturity_level"],
                "module_completion_rate": org_data["module_completion_rate"],
            }
        )

    platform_avg = (
        round(sum(all_valid_org_scores) / len(all_valid_org_scores), 2)
        if all_valid_org_scores
        else None
    )

    return {
        "total_organizations": len(orgs),
        "active_organizations": sum(
            1 for o in orgs if o.status == OrganizationStatus.ACTIVE.value
        ),
        "active_learners": total_active_learners,
        "total_submitted_assessments": total_submitted_assessments,
        "total_module_completions": total_module_completions,
        "total_game_attempts": total_game_attempts,
        "platform_average_velmiq_score": platform_avg,
        "organization_intelligence": org_summaries,
        "metric_definitions": _METRIC_DEFINITIONS,
    }
