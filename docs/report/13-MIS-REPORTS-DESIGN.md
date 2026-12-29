# 13. MIS Reports Design

Velmiq provides Management Information System (MIS) dashboards, AI-assisted diagnostic reports, and exportable records tailored to each leadership and learner role inside [analytics_service.py](file:///c:/Gitlab/collage%20project/valmiq/backend/app/services/analytics_service.py).

## 13.1 MIS Report Catalogue

| Report Name | Primary Consumer | Source Tables | Parameters & Output Format |
|---|---|---|---|
| **Organization Intelligence Report** | Org Admin / Sub Admin (`reports.view`) | `assessment_attempts`, `assessment_responses`, `users`, `departments`, `organization_competencies`, `module_assignments` | Filter by `department_id`, `start_date`, `end_date`; live cards, competency averages, skill gaps (`< 70%`), department comparison |
| **Executive Workforce Readiness & ROI Report** | Org Admin / Sub Admin (`reports.executive`) | `employee_skill_snapshots`, `assessment_attempts`, `module_assignments` | Pre-training vs. post-training score improvement delta, assessed coverage %, top & lowest readiness departments |
| **Individual Employee Diagnostic Profile** | Employee & Permitted Admin | `assessment_responses`, `employee_skill_snapshots`, `game_attempts`, `learning_recommendations`, `employee_badges` | Cumulative `velmiq_score`, strengths (`>= 75%`), weaknesses (`< 70%`), historical snapshots, activity feed |
| **Groq AI Skill-Gap & Study Plan Report** | Employee | `assessment_attempts.ai_analysis_json`, `learning_recommendations`, `training_modules`, `assessments` | Plain-English summary, `HIGH`/`MEDIUM` priority gap rationale per missed concept, matching course & exam links |
| **Analytics CSV Export (Individual / Department)** | Org Admin / Sub Admin (`reports.export`) | Dynamic `get_org_competency_catalog` + employee/department aggregates | Query params: `department_id`, `start_date`, `end_date`, `include_individual_details`; formula-sanitized `.csv` download + audit entry |
| **Team Engagement & Practice Leaderboard** | Employee & Org Team | `employee_gamification_profiles`, `employee_skill_snapshots`, `users` | Strictly `role = EMPLOYEE`; XP totals, daily streaks, badges, latest `velmiq_score` |
| **Platform Readiness & Audit Trail Report** | Superadmin / Org Admin | `organizations`, `users`, `audit_logs`, `assessment_attempts` | Paginated event logs (`action`, `actor_user_id`, `target_type`, `timestamp`) and tenant adoption stats |

---

## 13.2 Report Data Structures & Illustrative Outputs

### A. Organization Intelligence Report Layout (`/api/analytics/organization`)
| Metric Field | Calculation Basis | Example Output |
|---|---|---|
| `assessed_employees` / `unassessed_employees` | Count of active employees with vs. without valid `ASSESSED` data | `18 Assessed / 4 Unassessed` |
| `organization_average_velmiq_score` | Mean `velmiq_score` across **assessed employees only** (`null` if zero assessed) | `78.45%` |
| `competency_distribution` | Dynamic average across all org starter + custom skills (`organization_competencies`) | `Prompt Engineering: 81.2%`, `Cloud Security: 64.0% (Skill Gap)` |
| `training_effectiveness.average_delta` | Mean `(post_score - pre_score)` for employees who completed training & re-tested | `+14.8%` |

### B. Groq AI Skill-Gap Diagnosis Structure (`ai_analysis_json`)
```json
{
  "provider": "groq",
  "model": "llama-3.3-70b-versatile",
  "overall_summary": "Scored 65% on Onboarding Diagnostic. Strong in Python Automation (100%); priority improvement needed in Cloud Security.",
  "strengths": ["Python Automation (100% — ready for certification)"],
  "skill_gaps": [
    {
      "competency_key": "cloud_security",
      "competency_label": "Cloud Security",
      "score": 40.0,
      "priority": "HIGH",
      "gap_reason": "Missed least-privilege IAM policy boundary principles on production CI roles.",
      "study_plan": "Complete 'Cloud Security & IAM Hardening' + IAM Playbook PDF, then pass 'Cloud Security Specialist Exam' at 80%+.",
      "recommended_module_title": "Cloud Security & IAM Hardening",
      "recommended_assessment_title": "Cloud Security Specialist Exam"
    }
  ]
}
```

### C. Formula-Sanitized CSV Export Columns (`/api/analytics/export`)
- **Individual Detail Mode (`include_individual_details=true`):** `Employee Name`, `Employee ID`, `Email`, `Department`, `Assessment Status`, `Velmiq Score`, `Submitted Assessments`, `Modules Completed`, `Requires Training`, followed dynamically by **every active competency column** in that organization (`[c["label"] for c in org_comps]`).
- **Department Aggregate Mode (`include_individual_details=false`):** `Department`, `Total Employees`, `Assessed Employees`, `Unassessed Employees`, `Average Velmiq Score`, followed dynamically by every active competency column.

---

## 13.3 Enforced Analytical & Reporting Integrity Rules

1. **Zero Imputation for Unassessed Learners:** Unassessed employees retain `assessment_status = "UNASSESSED"` and `velmiq_score = null` (`"Unassessed"` / `"N/A"` in CSV), ensuring organization averages never drop falsely when newly onboarded staff haven't taken a diagnostic yet.
2. **Strict Separation of Engagement XP vs. Competency Proof:** Playing **Skill Arena** 2-minute drills updates `xp_total`, streaks, and `game_summary.average_accuracy`, **never** modifying `velmiq_score` or skill percentages.
3. **Leaderboard Role Isolation:** Both `/api/learning/leaderboard` and analytics employee aggregations strictly exclude `SUPERADMIN`, `ORGANIZATION_ADMIN`, and `SUB_ADMIN` accounts.
4. **CSV Spreadsheet Formula Neutralization:** Helper `_sanitize_csv_cell` prepends `'` to values beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` to prevent CSV injection attacks when administrators open downloads in Excel or Google Sheets.
5. **Audit Trail on Sensitive Exports:** Every CSV export writes an `ANALYTICS_REPORT_EXPORTED` entry in `audit_logs` recording actor identity, department scope, and export mode.
