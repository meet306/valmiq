"""Routes for custom skills, study materials, assessments, training courses, games, and leaderboard."""

from typing import Any
import uuid

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import (
    get_current_organization,
    get_current_user,
    require_permission,
)
from app.models import Organization, User
from app.schemas.learning import (
    AssessmentAssignRequest,
    AssessmentCreateRequest,
    CompetencyCreateRequest,
    MaterialUploadRequest,
    ModuleQuizSubmitRequest,
    RecommendationActionRequest,
    RecordGameAttemptRequest,
    SubmitAssessmentRequest,
    TrainingModuleAssignRequest,
    TrainingModuleCreateRequest,
)
from app.services.learning_service import (
    assign_assessment_to_all_employees,
    assign_assessment_to_users,
    assign_module_to_all_employees,
    assign_training_module_to_users,
    complete_module_assignment,
    complete_module_lesson,
    create_assessment,
    create_org_competency,
    create_training_module,
    delete_assessment,
    delete_learning_material,
    delete_org_competency,
    delete_training_module,
    get_assessment_attempt_review,
    get_learning_material,
    get_org_competency_catalog,
    get_org_gamification_leaderboard,
    list_employee_assessments,
    list_employee_modules,
    list_org_assessments,
    list_org_materials,
    list_org_training_modules,
    record_game_attempt,
    start_assessment_attempt,
    start_module_assignment,
    submit_assessment_attempt,
    submit_module_quiz,
    update_recommendation_status,
    upload_learning_material,
)
from app.services.seed_service import seed_organization_curriculum

router = APIRouter(prefix="/api/learning", tags=["Learning & Assessments"])


# --- Dynamic Organization Competencies (AI & Any Domain) ---


@router.get("/competencies")
def get_competencies(
    org: Organization = Depends(get_current_organization),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return built-in competencies merged with any custom skills created by this org."""
    return get_org_competency_catalog(db, org.id)


@router.post("/competencies", status_code=status.HTTP_201_CREATED)
def post_create_competency(
    payload: CompetencyCreateRequest,
    current_user: User = Depends(
        require_permission("training.manage", "assessment.manage", require_all=False)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Create a custom skill/competency in any domain (coding, sales, security, HR, etc.)."""
    row = create_org_competency(
        db,
        current_user,
        org.id,
        label=payload.label,
        key=payload.key,
        description=payload.description,
        category=payload.category,
    )
    return {
        "id": str(row.id),
        "key": row.key,
        "label": row.label,
        "description": row.description or "",
        "category": row.category,
        "is_custom": True,
    }


@router.delete("/competencies/{comp_key}")
def delete_competency(
    comp_key: str,
    current_user: User = Depends(
        require_permission("training.manage", "assessment.manage", require_all=False)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Remove a custom competency from the organization's active skill catalog."""
    delete_org_competency(db, current_user, org.id, comp_key)
    return {"message": "Custom skill removed."}


# --- Course Study Materials / Uploaded Files ---


@router.get("/materials")
def get_materials(
    module_id: uuid.UUID | None = Query(default=None),
    _: User = Depends(get_current_user),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """List uploaded study files (PDF, TXT, Docs, Slides) scoped to the org."""
    rows = list_org_materials(db, org.id, module_id=module_id)
    return [
        {
            "id": str(m.id),
            "module_id": str(m.module_id) if m.module_id else None,
            "title": m.title,
            "file_name": m.file_name,
            "content_type": m.content_type,
            "size_bytes": m.size_bytes,
            "download_url": f"/api/learning/materials/{m.id}/download",
            "created_at": m.created_at,
        }
        for m in rows
    ]


@router.post("/materials", status_code=status.HTTP_201_CREATED)
def post_upload_material(
    payload: MaterialUploadRequest,
    current_user: User = Depends(require_permission("training.manage")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Upload a study file (PDF, TXT, Markdown, Docs) scoped to the organization."""
    mat = upload_learning_material(
        db,
        current_user,
        org.id,
        title=payload.title,
        file_name=payload.file_name,
        content_type=payload.content_type,
        content_base64=payload.content_base64,
        module_id=payload.module_id,
    )
    return {
        "id": str(mat.id),
        "module_id": str(mat.module_id) if mat.module_id else None,
        "title": mat.title,
        "file_name": mat.file_name,
        "content_type": mat.content_type,
        "size_bytes": mat.size_bytes,
        "download_url": f"/api/learning/materials/{mat.id}/download",
        "created_at": mat.created_at,
    }


@router.get("/materials/{material_id}/download")
def download_material(
    material_id: uuid.UUID,
    _: User = Depends(get_current_user),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> Response:
    """Download an uploaded learning material file inside the authenticated org."""
    mat = get_learning_material(db, org.id, material_id)
    return Response(
        content=mat.content_bytes,
        media_type=mat.content_type or "application/octet-stream",
        headers={
            "Content-Disposition": f'attachment; filename="{mat.file_name}"',
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.delete("/materials/{material_id}")
def remove_material(
    material_id: uuid.UUID,
    current_user: User = Depends(require_permission("training.manage")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete an uploaded learning material file."""
    delete_learning_material(db, current_user, org.id, material_id)
    return {"message": "Learning file deleted."}


# --- Assessments & Universal Tests ---


@router.get("/assessments")
def get_org_assessments(
    _: User = Depends(
        require_permission("assessment.view", "assessment.manage", require_all=False)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """List organization assessments and question counts."""
    assessments = list_org_assessments(db, org.id)
    return [
        {
            "id": a.id,
            "title": a.title,
            "description": a.description,
            "category": a.category,
            "difficulty": a.difficulty,
            "estimated_minutes": a.estimated_minutes,
            "cover_image_url": a.cover_image_url,
            "passing_score": a.passing_score,
            "is_universal": bool(a.is_universal),
            "target_competency_key": a.target_competency_key,
            "is_active": a.is_active,
            "question_count": len(a.questions),
            "competencies": sorted({q.competency_key for q in a.questions}),
            "created_at": a.created_at,
        }
        for a in assessments
    ]


@router.post("/assessments", status_code=status.HTTP_201_CREATED)
def post_create_assessment(
    payload: AssessmentCreateRequest,
    current_user: User = Depends(require_permission("assessment.manage")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Create a universal test or competency-mapped certification exam inside the org."""
    assessment = create_assessment(
        db,
        current_user,
        org.id,
        title=payload.title,
        description=payload.description,
        category=payload.category,
        difficulty=payload.difficulty,
        estimated_minutes=payload.estimated_minutes,
        cover_image_url=payload.cover_image_url,
        passing_score=payload.passing_score,
        is_universal=payload.is_universal,
        target_competency_key=payload.target_competency_key,
        assign_to_all_employees=payload.assign_to_all_employees,
        questions=[q.model_dump() for q in payload.questions],
    )
    return {
        "id": assessment.id,
        "title": assessment.title,
        "description": assessment.description,
        "passing_score": assessment.passing_score,
        "is_universal": bool(assessment.is_universal),
        "target_competency_key": assessment.target_competency_key,
        "question_count": len(assessment.questions),
        "created_at": assessment.created_at,
    }


@router.post("/assessments/{assessment_id}/assign")
def post_assign_assessment(
    assessment_id: uuid.UUID,
    payload: AssessmentAssignRequest,
    current_user: User = Depends(require_permission("assessment.assign")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Assign an assessment to selected organization employees."""
    count = assign_assessment_to_users(
        db,
        current_user,
        org.id,
        assessment_id,
        payload.user_ids,
        due_at=payload.due_at,
    )
    return {"assigned_count": count, "message": f"Assigned to {count} user(s)."}


@router.post("/assessments/{assessment_id}/assign-all")
def post_assign_assessment_all(
    assessment_id: uuid.UUID,
    current_user: User = Depends(require_permission("assessment.assign")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Assign an assessment to all active employees in the organization."""
    count = assign_assessment_to_all_employees(db, current_user, org.id, assessment_id)
    return {
        "assigned_count": count,
        "message": f"Assigned to all active employees ({count} new assignment(s)).",
    }


@router.delete("/assessments/{assessment_id}")
def remove_assessment(
    assessment_id: uuid.UUID,
    current_user: User = Depends(require_permission("assessment.manage")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete an assessment inside the organization."""
    delete_assessment(db, current_user, org.id, assessment_id)
    return {"message": "Assessment deleted."}


# --- Training Courses & Modules ---


@router.get("/modules")
def get_org_modules(
    _: User = Depends(
        require_permission("training.view", "training.manage", require_all=False)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """List organization training courses and attached learning materials."""
    modules = list_org_training_modules(db, org.id)
    materials = list_org_materials(db, org.id)
    mats_by_mod: dict[uuid.UUID, list[dict[str, Any]]] = {}
    for m in materials:
        if m.module_id:
            mats_by_mod.setdefault(m.module_id, []).append(
                {
                    "id": str(m.id),
                    "title": m.title,
                    "file_name": m.file_name,
                    "content_type": m.content_type,
                    "size_bytes": m.size_bytes,
                    "download_url": f"/api/learning/materials/{m.id}/download",
                }
            )
    return [
        {
            "id": m.id,
            "title": m.title,
            "description": m.description,
            "competency_key": m.competency_key,
            "level": m.level,
            "thumbnail_url": m.thumbnail_url,
            "video_url": m.video_url,
            "video_duration_seconds": m.video_duration_seconds,
            "lessons_count": len(m.lessons_json or []),
            "quiz_count": len(m.quiz_json or []),
            "materials": mats_by_mod.get(m.id, []),
            "estimated_minutes": m.estimated_minutes,
            "xp_reward": m.xp_reward,
            "is_active": m.is_active,
            "created_at": m.created_at,
        }
        for m in modules
    ]


@router.post("/modules", status_code=status.HTTP_201_CREATED)
def post_create_module(
    payload: TrainingModuleCreateRequest,
    current_user: User = Depends(require_permission("training.manage")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Create a rich training course scoped to the organization."""
    module = create_training_module(
        db,
        current_user,
        org.id,
        title=payload.title,
        description=payload.description,
        competency_key=payload.competency_key,
        level=payload.level,
        thumbnail_url=payload.thumbnail_url,
        video_url=payload.video_url,
        video_duration_seconds=payload.video_duration_seconds,
        lessons=payload.lessons,
        quiz_questions=payload.quiz_questions,
        material_ids=payload.material_ids,
        assign_to_all_employees=payload.assign_to_all_employees,
        estimated_minutes=payload.estimated_minutes,
        xp_reward=payload.xp_reward,
    )
    return {
        "id": module.id,
        "title": module.title,
        "description": module.description,
        "competency_key": module.competency_key,
        "estimated_minutes": module.estimated_minutes,
        "xp_reward": module.xp_reward,
        "created_at": module.created_at,
    }


@router.post("/modules/{module_id}/assign")
def post_assign_module(
    module_id: uuid.UUID,
    payload: TrainingModuleAssignRequest,
    current_user: User = Depends(require_permission("training.assign")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Assign a training course to selected organization employees."""
    count = assign_training_module_to_users(
        db, current_user, org.id, module_id, payload.user_ids
    )
    return {"assigned_count": count, "message": f"Assigned to {count} user(s)."}


@router.post("/modules/{module_id}/assign-all")
def post_assign_module_all(
    module_id: uuid.UUID,
    current_user: User = Depends(require_permission("training.assign")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Assign a training course to all active employees in the organization."""
    count = assign_module_to_all_employees(db, current_user, org.id, module_id)
    return {
        "assigned_count": count,
        "message": f"Assigned to all active employees ({count} new assignment(s)).",
    }


@router.delete("/modules/{module_id}")
def remove_module(
    module_id: uuid.UUID,
    current_user: User = Depends(require_permission("training.manage")),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Delete a training course inside the organization."""
    delete_training_module(db, current_user, org.id, module_id)
    return {"message": "Training course deleted."}


# --- Employee Execution Endpoints ---


@router.get("/my-assessments")
def get_my_assessments(
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return assessments assigned to the currently authenticated user."""
    _ = org
    return list_employee_assessments(db, current_user)


@router.post("/assessments/{assessment_id}/start", status_code=status.HTTP_201_CREATED)
def post_start_assessment(
    assessment_id: uuid.UUID,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Start or retake an assigned assessment."""
    _ = org
    attempt = start_assessment_attempt(db, current_user, assessment_id)
    return {
        "attempt_id": attempt.id,
        "assessment_id": attempt.assessment_id,
        "attempt_number": attempt.attempt_number,
        "status": attempt.status,
        "started_at": attempt.started_at,
    }


@router.post("/attempts/{attempt_id}/submit")
def post_submit_attempt(
    attempt_id: uuid.UUID,
    payload: SubmitAssessmentRequest,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Submit and grade an assessment attempt (running Groq AI skill-gap diagnosis)."""
    _ = org
    attempt = submit_assessment_attempt(
        db,
        current_user,
        attempt_id,
        [a.model_dump() for a in payload.answers],
    )
    return get_assessment_attempt_review(db, current_user, attempt.id)


@router.get("/attempts/{attempt_id}/review")
def get_attempt_review(
    attempt_id: uuid.UUID,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Return full question-by-question review and AI gap diagnosis for a submitted attempt."""
    _ = org
    return get_assessment_attempt_review(db, current_user, attempt_id)


@router.get("/my-modules")
def get_my_modules(
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return training courses + downloadable materials assigned to the authenticated user."""
    rows = list_employee_modules(db, current_user)
    materials = list_org_materials(db, org.id)
    mats_by_mod: dict[uuid.UUID, list[dict[str, Any]]] = {}
    for m in materials:
        if m.module_id:
            mats_by_mod.setdefault(m.module_id, []).append(
                {
                    "id": str(m.id),
                    "title": m.title,
                    "file_name": m.file_name,
                    "content_type": m.content_type,
                    "size_bytes": m.size_bytes,
                    "download_url": f"/api/learning/materials/{m.id}/download",
                }
            )
    return [
        {
            "assignment_id": r.id,
            "module_id": r.module_id,
            "title": r.module.title if r.module else "Module",
            "description": r.module.description if r.module else None,
            "competency_key": r.module.competency_key if r.module else "",
            "level": r.module.level if r.module else "INTERMEDIATE",
            "thumbnail_url": r.module.thumbnail_url if r.module else None,
            "video_url": r.module.video_url if r.module else None,
            "video_duration_seconds": r.module.video_duration_seconds if r.module else 300,
            "lessons": (r.module.lessons_json or []) if r.module else [],
            "materials": mats_by_mod.get(r.module_id, []),
            "completed_lesson_ids": r.completed_lessons_json or [],
            "quiz_questions": [
                {
                    "id": q.get("id"),
                    "type": q.get("type") or q.get("question_type") or "mcq",
                    "prompt": q.get("prompt"),
                    "options": q.get("options", []),
                    "snippet": (q.get("metadata") or {}).get("snippet"),
                    "placeholder": (q.get("metadata") or {}).get("placeholder"),
                    "min_length": (q.get("metadata") or {}).get(
                        "min_length", q.get("min_length", 20)
                    ),
                    "expected_count": len(
                        (q.get("metadata") or {}).get("correct_indices")
                        or q.get("correct_indices")
                        or []
                    )
                    if ((q.get("type") or q.get("question_type")) == "multi_select")
                    else None,
                    "image_url": q.get("image_url"),
                }
                for q in ((r.module.quiz_json or []) if r.module else [])
            ],
            "quiz_score": r.quiz_score,
            "estimated_minutes": r.module.estimated_minutes if r.module else 0,
            "xp_reward": r.module.xp_reward if r.module else 0,
            "status": r.status,
            "progress_percent": r.progress_percent,
            "started_at": r.started_at,
            "completed_at": r.completed_at,
            "assigned_at": r.assigned_at,
        }
        for r in rows
    ]


@router.post("/my-modules/{assignment_id}/start")
def post_start_my_module(
    assignment_id: uuid.UUID,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Start an assigned training module."""
    _ = org
    row = start_module_assignment(db, current_user, assignment_id)
    return {"assignment_id": row.id, "status": row.status, "progress_percent": row.progress_percent}


@router.post("/my-modules/{assignment_id}/lessons/{lesson_id}/complete")
def post_complete_my_module_lesson(
    assignment_id: uuid.UUID,
    lesson_id: str,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Mark an individual lesson inside a module assignment as completed."""
    _ = org
    row = complete_module_lesson(db, current_user, assignment_id, lesson_id)
    return {
        "assignment_id": row.id,
        "status": row.status,
        "progress_percent": row.progress_percent,
        "completed_lesson_ids": row.completed_lessons_json or [],
    }


@router.post("/my-modules/{assignment_id}/quiz")
def post_submit_module_quiz(
    assignment_id: uuid.UUID,
    payload: ModuleQuizSubmitRequest,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Grade an in-module knowledge-check quiz and auto-complete module on pass."""
    _ = org
    return submit_module_quiz(
        db,
        current_user,
        assignment_id,
        [a.model_dump() for a in payload.answers],
    )


@router.post("/my-modules/{assignment_id}/complete")
def post_complete_my_module(
    assignment_id: uuid.UUID,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Complete an assigned training module."""
    _ = org
    row = complete_module_assignment(db, current_user, assignment_id)
    return {
        "assignment_id": row.id,
        "status": row.status,
        "progress_percent": row.progress_percent,
        "completed_at": row.completed_at,
    }


@router.post("/games/record", status_code=status.HTTP_201_CREATED)
def post_record_game(
    payload: RecordGameAttemptRequest,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Record a completed skill practice game attempt."""
    _ = org
    attempt = record_game_attempt(
        db,
        current_user,
        game_key=payload.game_key,
        game_title=payload.game_title,
        competency_key=payload.competency_key,
        correct_count=payload.correct_count,
        total_count=payload.total_count,
    )
    return {
        "id": attempt.id,
        "game_title": attempt.game_title,
        "accuracy_percent": attempt.accuracy_percent,
        "xp_earned": attempt.xp_earned,
        "completed_at": attempt.completed_at,
    }


@router.post("/seed-curriculum")
def post_seed_curriculum(
    current_user: User = Depends(
        require_permission("training.manage", "assessment.manage", require_all=True)
    ),
    org: Organization = Depends(get_current_organization),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Idempotently load all 8 starter courses & assessments into the org."""
    result = seed_organization_curriculum(
        db, org_id=org.id, actor=current_user, assign_to_employees=True
    )
    return {
        **result,
        "message": (
            f"Loaded {result['modules_added']} module(s), "
            f"{result['assessments_added']} assessment(s), and "
            f"created {result['assignments_created']} employee assignment(s)."
        ),
    }


@router.get("/leaderboard")
def get_leaderboard(
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return engagement XP leaderboard for active employees of the organization."""
    return get_org_gamification_leaderboard(db, org.id, current_user)


@router.patch("/recommendations/{recommendation_id}")
def patch_recommendation(
    recommendation_id: uuid.UUID,
    payload: RecommendationActionRequest,
    org: Organization = Depends(get_current_organization),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    """Update a personal learning recommendation status."""
    _ = org
    rec = update_recommendation_status(
        db, current_user, recommendation_id, payload.status
    )
    return {"id": rec.id, "status": rec.status}
