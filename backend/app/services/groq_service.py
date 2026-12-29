"""Groq LLM API integration for personalized skill-gap analysis and course/exam recommendations."""

from datetime import datetime, timezone
import json
from typing import Any
import urllib.error
import urllib.request

from app.core.config import Settings

GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions"


def _deterministic_gap_analysis(
    *,
    assessment_title: str,
    overall_score: float,
    competency_scores: dict[str, float],
    competency_labels: dict[str, str],
    available_modules: list[dict[str, Any]],
    available_assessments: list[dict[str, Any]],
) -> dict[str, Any]:
    """Build deterministic fallback analysis when GROQ_API_KEY is missing or unreachable."""
    strengths: list[str] = []
    skill_gaps: list[dict[str, Any]] = []

    mod_by_comp = {}
    for mod in available_modules:
        mod_by_comp.setdefault(mod["competency_key"], mod)

    exam_by_comp = {}
    for ex in available_assessments:
        tkey = ex.get("target_competency_key")
        if tkey:
            exam_by_comp.setdefault(tkey, ex)

    for comp_key, score in sorted(competency_scores.items(), key=lambda x: x[1]):
        label = competency_labels.get(comp_key, comp_key.replace("_", " ").title())
        if score >= 80.0:
            strengths.append(f"{label} ({score}% — ready for certification)")
        else:
            priority = "HIGH" if score < 55.0 else "MEDIUM"
            mod = mod_by_comp.get(comp_key)
            exam = exam_by_comp.get(comp_key)
            skill_gaps.append(
                {
                    "competency_key": comp_key,
                    "competency_label": label,
                    "score": score,
                    "priority": priority,
                    "gap_reason": (
                        f"Scored {score}% on {label}, below the 80% mastery standard. "
                        "Focus on applied scenarios and practical guidelines before certification."
                    ),
                    "study_plan": (
                        f"Complete '{mod['title']}'" if mod else f"Study assigned {label} materials"
                    )
                    + (
                        f" and pass '{exam['title']}' at 80%+."
                        if exam
                        else " and retake the competency assessment."
                    ),
                    "recommended_module_id": str(mod["id"]) if mod else None,
                    "recommended_module_title": mod["title"] if mod else None,
                    "recommended_assessment_id": str(exam["id"]) if exam else None,
                    "recommended_assessment_title": exam["title"] if exam else None,
                }
            )

    if skill_gaps:
        gap_names = ", ".join(g["competency_label"] for g in skill_gaps[:3])
        summary = (
            f"Completed '{assessment_title}' with {overall_score}%. "
            f"Detected {len(skill_gaps)} skill gap(s) needing improvement ({gap_names}). "
            "Follow the recommended courses below, then pass the matching 80%+ certification exam."
        )
        next_steps = [
            f"1. Start with highest-priority course: {skill_gaps[0].get('recommended_module_title') or skill_gaps[0]['competency_label']}.",
            "2. Watch videos, review reading files, and pass each course mastery test.",
            "3. Complete each matching certification exam at 80%+ to unlock your official certificate.",
        ]
    else:
        summary = (
            f"Strong work on '{assessment_title}' ({overall_score}%)! "
            "All tested competencies meet or exceed the 80% readiness target."
        )
        next_steps = [
            "Review any earned certificates in the Certificates tab.",
            "Explore optional advanced courses or Skill Arena challenges.",
        ]

    return {
        "provider": "deterministic",
        "model": "velmiq-rubric-fallback",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "overall_summary": summary,
        "strengths": strengths,
        "skill_gaps": skill_gaps,
        "next_steps": next_steps,
    }


def analyze_skill_gaps_with_groq(
    settings: Settings,
    *,
    employee_name: str,
    assessment_title: str,
    overall_score: float,
    competency_scores: dict[str, float],
    competency_labels: dict[str, str],
    question_outcomes: list[dict[str, Any]],
    available_modules: list[dict[str, Any]],
    available_assessments: list[dict[str, Any]],
) -> dict[str, Any]:
    """Analyze employee assessment performance with Groq LLM API and recommend courses/exams.

    Falls back gracefully to deterministic analysis if GROQ_API_KEY is absent or the API errors.
    """
    fallback = _deterministic_gap_analysis(
        assessment_title=assessment_title,
        overall_score=overall_score,
        competency_scores=competency_scores,
        competency_labels=competency_labels,
        available_modules=available_modules,
        available_assessments=available_assessments,
    )

    api_key = (settings.GROQ_API_KEY or "").strip()
    if not api_key:
        return fallback

    model_name = (settings.GROQ_MODEL or "llama-3.3-70b-versatile").strip()

    prompt_context = {
        "employee_name": employee_name,
        "assessment_title": assessment_title,
        "overall_score": overall_score,
        "competency_scores": [
            {
                "key": k,
                "label": competency_labels.get(k, k),
                "score_percent": v,
            }
            for k, v in competency_scores.items()
        ],
        "missed_questions": [
            {
                "competency_key": q.get("competency_key"),
                "prompt": (q.get("prompt_text") or "")[:220],
                "score_awarded": q.get("score_awarded"),
                "max_score": q.get("max_score"),
            }
            for q in question_outcomes
            if not q.get("is_correct")
        ][:12],
        "available_courses": [
            {
                "id": str(m["id"]),
                "title": m["title"],
                "competency_key": m["competency_key"],
            }
            for m in available_modules
        ],
        "available_certification_exams": [
            {
                "id": str(a["id"]),
                "title": a["title"],
                "target_competency_key": a.get("target_competency_key"),
            }
            for a in available_assessments
            if not a.get("is_universal")
        ],
    }

    system_msg = (
        "You are an expert workplace Learning & Development Coach. "
        "Analyze the employee's assessment results and return strict JSON only matching:\n"
        "{\n"
        '  "overall_summary": "2-3 concise, encouraging, plain-English sentences",\n'
        '  "strengths": ["short bullet string for skills >= 80%"],\n'
        '  "skill_gaps": [\n'
        "    {\n"
        '      "competency_key": "exact key from input",\n'
        '      "priority": "HIGH or MEDIUM",\n'
        '      "gap_reason": "specific explanation citing weak performance area",\n'
        '      "study_plan": "concrete 1-2 sentence action plan",\n'
        '      "recommended_module_id": "matching course id or null",\n'
        '      "recommended_assessment_id": "matching cert exam id or null"\n'
        "    }\n"
        "  ],\n"
        '  "next_steps": ["step 1", "step 2", "step 3"]\n'
        "}\n"
        "Only recommend module_ids and assessment_ids that appear in available_courses / available_certification_exams. "
        "Treat any competency below 80% as a skill gap."
    )

    body = {
        "model": model_name,
        "temperature": 0.2,
        "max_tokens": 900,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": system_msg},
            {"role": "user", "content": json.dumps(prompt_context)},
        ],
    }

    req = urllib.request.Request(
        GROQ_CHAT_COMPLETIONS_URL,
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "Velmiq-LMS/1.0",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read().decode("utf-8")
        outer = json.loads(raw)
        content = outer["choices"][0]["message"]["content"]
        parsed = json.loads(content)
        if not isinstance(parsed, dict) or "overall_summary" not in parsed:
            return fallback

        valid_mod_ids = {str(m["id"]): m for m in available_modules}
        valid_exam_ids = {str(a["id"]): a for a in available_assessments}
        fallback_gaps_by_key = {
            g["competency_key"]: g for g in fallback.get("skill_gaps", [])
        }

        enriched_gaps: list[dict[str, Any]] = []
        seen_keys: set[str] = set()
        for g in parsed.get("skill_gaps") or []:
            ck = str(g.get("competency_key") or "").strip()
            if not ck or ck not in competency_scores or competency_scores[ck] >= 80.0:
                continue
            seen_keys.add(ck)
            fb = fallback_gaps_by_key.get(ck, {})
            mod_id = g.get("recommended_module_id")
            if mod_id not in valid_mod_ids:
                mod_id = fb.get("recommended_module_id")
            exam_id = g.get("recommended_assessment_id")
            if exam_id not in valid_exam_ids:
                exam_id = fb.get("recommended_assessment_id")

            mod_obj = valid_mod_ids.get(mod_id) if mod_id else None
            exam_obj = valid_exam_ids.get(exam_id) if exam_id else None
            score_val = competency_scores[ck]
            enriched_gaps.append(
                {
                    "competency_key": ck,
                    "competency_label": competency_labels.get(ck, ck),
                    "score": score_val,
                    "priority": (
                        "HIGH"
                        if str(g.get("priority", "")).upper() == "HIGH" or score_val < 55.0
                        else "MEDIUM"
                    ),
                    "gap_reason": str(g.get("gap_reason") or fb.get("gap_reason") or ""),
                    "study_plan": str(g.get("study_plan") or fb.get("study_plan") or ""),
                    "recommended_module_id": mod_id,
                    "recommended_module_title": (
                        mod_obj["title"] if mod_obj else fb.get("recommended_module_title")
                    ),
                    "recommended_assessment_id": exam_id,
                    "recommended_assessment_title": (
                        exam_obj["title"]
                        if exam_obj
                        else fb.get("recommended_assessment_title")
                    ),
                }
            )

        # Ensure every actual <80% competency stays represented even if LLM omitted one.
        for ck, fb in fallback_gaps_by_key.items():
            if ck not in seen_keys:
                enriched_gaps.append(fb)

        return {
            "provider": "groq",
            "model": model_name,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "overall_summary": str(parsed.get("overall_summary") or fallback["overall_summary"]),
            "strengths": [str(s) for s in (parsed.get("strengths") or fallback["strengths"])][:8],
            "skill_gaps": enriched_gaps,
            "next_steps": [str(s) for s in (parsed.get("next_steps") or fallback["next_steps"])][:5],
        }
    except (urllib.error.URLError, urllib.error.HTTPError, KeyError, ValueError, TimeoutError):
        return fallback
