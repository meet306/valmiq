## 13. MIS Reports Design 

Velmiq provides Management Information System (MIS) dashboards, AI-assisted diagnostic reports, and exportable records tailored to each leadership and learner role inside analytics_service.py . 

### 13.1 MIS Report Catalogue 

|Report Name|Primary<br>Consumer|Source Tables|Parameters & Output Format|
|---|---|---|---|
|Organization<br>Intelligence Report|Org / Sub Admin<br>(<br>reports.view<br>)|assessment_attempt<br>s ,<br>assessment_response<br>s ,<br>users ,<br>departments ,<br>organization_compet<br>encies|Filter by<br>department_id ,<br>start_date ,<br>end_date ; live<br>cards, competency averages,<br>skill gaps (<br>< 70% )|
|Executive Workforce<br>Readiness & ROI|Org / Sub Admin<br>(<br>reports.exec<br>utive )|employee_skill_snap<br>shots ,<br>assessment_attempt<br>s ,<br>module_assignments|Pre- vs. post-training score<br>improvement delta, assessed<br>coverage %, top & lowest<br>readiness departments|
|Individual Employee<br>Diagnostic Profile|Employee &<br>Admin|assessment_response<br>s ,<br>employee_skill_snap<br>shots ,<br>game_attempts ,<br>learning_recommenda<br>tions|Cumulative<br>velmiq_score ,<br>strengths (<br>>= 75% ),<br>weaknesses (<br>< 70% ), historical<br>snapshots|
|Groq AI Skill-Gap &<br>Study Plan|Employee|assessment_attempts<br>.ai_analysis_json ,<br>learning_recommenda<br>tions ,<br>training_modules|Plain-English summary,<br>HIGH /<br>MEDIUMpriority gap<br>rationale, matching course &<br>exam links|
|Analytics CSV Export|Org / Sub Admin (<br>reports.export )|Dynamic org competency catalog +<br>employee/department<br>aggregates|Query params:<br>department_id , include_individual_details ;<br>formula-sanitized<br>.csv<br>download + audit entry|
|Team Engagement<br>Leaderboard|Employee &<br>Team|employee_gamificati<br>on_profiles ,<br>employee_skill_snap<br>shots ,<br>users|Strictly<br>role = EMPLOYEE ; XP<br>totals, daily streaks, badges,<br>latest<br>velmiq_score|
|Platform Readiness<br>& Audit Trail|Superadmin /<br>Org Admin|organizations ,<br>users ,<br>audit_logs ,<br>assessment_attempt<br>s|Paginated event logs (<br>action ,<br>actor_user_id ,<br>target_type ,<br>timestamp )|

### 13.2 Report Data Structures & Illustrative Outputs 

A. Organization Intelligence Report Layout ( /api/analytics/organization ) 

|Metric Field|Calculation Basis|Example Output|
|---|---|---|
|assessed_employees / unassessed|Count of active employees with vs. without valid ASSESSED data|18 Assessed / 4 Unassessed|
|organization_average_velmiq_score|Mean velmiq_score across assessed employees only (null if zero)|78.45%|
|competency_distribution|Dynamic average across all org starter + custom skills|Prompt Eng: 81.2%, Cloud Sec: 64.0%|
|training_effectiveness.average_delta|Mean (post_score − pre_score) after training & re-test|+14.8%|

##### B. Groq AI Skill-Gap Diagnosis Structure ( ai_analysis_json ) 

```json
{
    "provider": "groq",
    "model": "llama-3.3-70b-versatile",
    "overall_summary": "Scored 65% on Onboarding Diagnostic. Strong in Python Automation
  (100%); priority improvement needed in Cloud Security.",
    "strengths": ["Python Automation (100% — ready for certification)"],
    "skill_gaps": [
      {
        "competency_key": "cloud_security",
        "competency_label": "Cloud Security",
        "score": 40.0,
        "priority": "HIGH",
        "gap_reason": "Missed least-privilege IAM policy boundary principles on production CI
  roles.",
        "study_plan": "Complete 'Cloud Security & IAM Hardening' + IAM Playbook PDF, then pass
  'Cloud Security Specialist Exam' at 80%+.",
        "recommended_module_title": "Cloud Security & IAM Hardening",
        "recommended_assessment_title": "Cloud Security Specialist Exam"
      }
    ]
  }
``` 

C. Formula-Sanitized CSV Export Columns ( /api/analytics/export ) 

Individual Detail Mode ( include_individual_details=true ): Employee Name , Employee ID , Email , Department , Assessment Status , Velmiq Score , Submitted Assessments , Modules Completed , Requires Training , followed dynamically by every active competency column in that organization. 

Department Aggregate Mode ( include_individual_details=false ): Department , Total Employees , Assessed Employees , Unassessed Employees , Average Velmiq Score , followed dynamically by every active competency column. 

### 13.3 Enforced Analytical & Reporting Integrity Rules 

1. Zero Imputation for Unassessed Learners: Unassessed employees retain assessment_status = "UNASSESSED" and velmiq_score = null ( "Unassessed" / "N/A" in CSV). 

2. Strict Separation of Engagement XP vs. Competency Proof: Playing Skill Arena 2-minute drills updates xp_total , streaks, and game_summary.average_accuracy , never modifying velmiq_score or skill percentages. 

3. Leaderboard Role Isolation: Both /api/learning/leaderboard and analytics employee aggregations strictly exclude SUPERADMIN , ORGANIZATION_ADMIN , and SUB_ADMIN accounts. 

4. CSV Spreadsheet Formula Neutralization: Helper _sanitize_csv_cell prepends ' to values beginning with = , + , - , @ , \t , or \r . 

5. Audit Trail on Sensitive Exports: Every CSV export writes an ANALYTICS_REPORT_EXPORTED entry in audit_logs recording actor identity, department scope, and export mode.
