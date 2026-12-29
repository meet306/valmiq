"""Pydantic schemas for custom skills, materials, assessments, courses, games, and AI gap analysis."""

from datetime import datetime
from typing import Any
import uuid

from pydantic import BaseModel, Field


class CompetencyCreateRequest(BaseModel):
    """Create a custom organization competency/skill across any domain."""

    label: str = Field(..., min_length=2, max_length=150)
    key: str | None = Field(default=None, max_length=64)
    description: str | None = Field(default=None, max_length=1000)
    category: str = Field(default="GENERAL", max_length=64)


class MaterialUploadRequest(BaseModel):
    """Upload a study file (PDF, TXT, MD, DOCX, PPTX, CSV) encoded as base64."""

    title: str = Field(..., min_length=2, max_length=255)
    file_name: str = Field(..., min_length=1, max_length=255)
    content_type: str = Field(default="application/octet-stream", max_length=120)
    content_base64: str = Field(..., min_length=4)
    module_id: uuid.UUID | None = None


class AssessmentQuestionCreate(BaseModel):
    """Single competency-mapped assessment question (mcq, typing, or multi_select)."""

    competency_key: str = Field(..., min_length=2, max_length=64)
    question_type: str = Field(default="mcq", max_length=32)
    prompt_text: str = Field(..., min_length=5, max_length=3000)
    options: list[str] = Field(default_factory=list, max_length=8)
    correct_option_index: int = Field(default=0, ge=0)
    metadata: dict[str, Any] | None = None
    explanation: str | None = Field(default=None, max_length=2000)
    image_url: str | None = Field(default=None, max_length=512)
    max_score: float = Field(default=10.0, gt=0, le=100)


class AssessmentCreateRequest(BaseModel):
    """Payload to create an assessment (universal diagnostic or skill certification) in an organization."""

    title: str = Field(..., min_length=3, max_length=255)
    description: str | None = Field(default=None, max_length=1000)
    category: str = Field(default="COMPREHENSIVE", max_length=64)
    difficulty: str = Field(default="STANDARD", max_length=32)
    estimated_minutes: int = Field(default=15, ge=1, le=240)
    cover_image_url: str | None = Field(default=None, max_length=512)
    passing_score: float = Field(default=80.0, ge=0, le=100)
    is_universal: bool = Field(default=False)
    target_competency_key: str | None = Field(default=None, max_length=64)
    assign_to_all_employees: bool = Field(default=False)
    questions: list[AssessmentQuestionCreate] = Field(..., min_length=1, max_length=50)


class AssessmentAssignRequest(BaseModel):
    """Payload to assign an assessment to organization employees."""

    user_ids: list[uuid.UUID] = Field(..., min_length=1)
    due_at: datetime | None = None


class AnswerSubmissionItem(BaseModel):
    """Single submitted answer inside an assessment attempt."""

    question_id: uuid.UUID
    selected_option_index: int | None = Field(default=None, ge=0)
    selected_indices: list[int] | None = None
    text_answer: str | None = Field(default=None, max_length=4000)


class SubmitAssessmentRequest(BaseModel):
    """Payload to submit and grade an assessment attempt."""

    answers: list[AnswerSubmissionItem] = Field(..., min_length=1)


class TrainingModuleCreateRequest(BaseModel):
    """Payload to create an organization training course with videos, reading lessons, files, and tests."""

    title: str = Field(..., min_length=3, max_length=255)
    description: str | None = Field(default=None, max_length=2000)
    competency_key: str = Field(..., min_length=2, max_length=64)
    level: str = Field(default="INTERMEDIATE", max_length=32)
    thumbnail_url: str | None = Field(default=None, max_length=512)
    video_url: str | None = Field(default=None, max_length=512)
    video_duration_seconds: int = Field(default=300, ge=10, le=14400)
    lessons: list[dict] | None = None
    quiz_questions: list[dict] | None = None
    material_ids: list[uuid.UUID] | None = None
    assign_to_all_employees: bool = Field(default=False)
    estimated_minutes: int = Field(default=20, ge=1, le=600)
    xp_reward: int = Field(default=100, ge=0, le=1000)


class ModuleQuizAnswerItem(BaseModel):
    """Single answer submitted for an in-module knowledge-check quiz."""

    question_id: str
    selected_index: int | None = Field(default=None, ge=0)
    selected_indices: list[int] | None = None
    text_answer: str | None = Field(default=None, max_length=4000)


class ModuleQuizSubmitRequest(BaseModel):
    """Payload to submit and grade a training module's knowledge check quiz."""

    answers: list[ModuleQuizAnswerItem] = Field(..., min_length=1)


class TrainingModuleAssignRequest(BaseModel):
    """Payload to assign a training module to organization employees."""

    user_ids: list[uuid.UUID] = Field(..., min_length=1)


class RecordGameAttemptRequest(BaseModel):
    """Payload to record a completed practice game attempt."""

    game_key: str = Field(..., min_length=2, max_length=64)
    game_title: str = Field(..., min_length=2, max_length=255)
    competency_key: str = Field(..., min_length=2, max_length=64)
    correct_count: int = Field(..., ge=0)
    total_count: int = Field(..., ge=1, le=100)


class RecommendationActionRequest(BaseModel):
    """Payload to act on a personal learning recommendation."""

    status: str = Field(..., min_length=2, max_length=32)
