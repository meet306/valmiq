## 10. UML Diagrams 

### 10.1 Use Case Diagram 

![Figure 10.1](images/fig-10-1-use-case.png)

Figure 10.1: System-Wide Actors (Superadmin, Org Admin, Sub Admin, Employee) and Primary Use Cases.

- Superadmin: Provision/Suspend Organizations, Platform Audit & Safeguarded Reset. 

- Organization Admin: Manage Departments & Employee Invites, Delegate 24 RBAC Permissions, Author Custom Skills & Upload Study Files, Create Courses, Universal Tests & Cert Exams, View Org/Executive Analytics & Export CSV. 

Sub Admin: Executes permitted subset of Org Admin use cases enforced by user_permissions . 

- Employee: Activate Account via Email Token, Take Universal Diagnostic & Cert Exams, Receive Groq AI Gap Plan & Auto-Enrollments, Study Videos/Files & Pass Mastery Test, Download 80%+ Certificate & Play Skill Arena. 

### 10.2 Class Diagram (Core Domain Model) 

![Figure 10.2](images/fig-10-2-class.png)

Figure 10.2: Velmiq Core Domain Class Model (25 Entities & Associations). 

Core entity relationships center around Organization owning User , OrganizationCompetency , Assessment , and TrainingModule . Each TrainingModule attaches zero or more LearningMaterial binary files. Each User submits AssessmentAttempt records, tracks longitudinal EmployeeSkillSnapshot checkpoints, and receives targeted LearningRecommendation links to courses and certification exams.

### 10.3 Sequence Diagrams 

![Figure 10.3](images/fig-10-3-sequence.png)

Figure 10.3: End-to-End Diagnostic, Video Course & Certification Sequence Diagram. 

Sequence 10.3.1 — Authentication & Cookie Setup: User submits credentials → Cloudflare Proxy forwards POST /api/auth/login → FastAPI verifies Argon2id hash → inserts HMAC digests into user_sessions → sets HttpOnly velmiq_session + velmiq_csrf → Proxy strips Domain= for first-party browser storage → redirects by role. 

Sequence 10.3.2 — Universal Assessment Submission & Groq AI Pipeline: Employee submits test with X-CSRF-Token → Deterministic rubric grades mcq / multi_select / typing → saves AssessmentResponse + EmployeeSkillSnapshot → invokes Groq llama-3.3-70b-versatile (or deterministic fallback) → validates recommended IDs against active DB records → auto-enrolls gap courses/exams → returns full review.

### 10.4 Activity Diagrams 

![Figure 10.4](images/fig-10-4-activity.png)

Figure 10.4: Learner Activity Flowchart & Decision Gates (Baseline → Remediation → 80%+ Certification). 

Activity 10.4.1 — Org Admin Custom LMS Workflow: Open LMS Studio → Tab 1: Add custom skill → Tab 2: Upload study files to PostgreSQL, add video/reading lessons & mastery quiz → Tab 3: Create Universal Entry Test or Certification Exam ( 80% gate) → Assign to all active/new employees. 

Activity 10.4.2 — Employee Diagnose → Remediate → Certify Lifecycle: Activate account → Complete pending Universal Test → Review Groq AI Skill-Gap Report → Auto-enrolled in skills scoring < 80% → Watch video, download study PDF, pass mastery quiz ( >= 60% ) → Pass Certification Exam ( >= 80% ) → Unlock Printable Certificate ( VLM-... ) & Badge.
