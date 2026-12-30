# 10. UML Diagrams

This chapter documents the behavioral and structural UML models of **Velmiq**: **Use Case Diagrams**, **Domain Class Diagram**, **Sequence Diagrams**, and **Activity Diagrams**. Both high-resolution visual diagram exports (`images/*.png`) and live updated Mermaid specifications covering the 25-table LMS + Groq architecture are included.

---

## 10.1 Use Case Diagram

![Velmiq Use Case Diagram](../diagram/03_velmiq_uml_usecase.png)  
*Figure 10.1: System-Wide Actors and Primary Use Cases.*

### Complete Role-Based Use Case Specification
```mermaid
flowchart LR
  SA["Superadmin"]
  OA["Organization Admin"]
  SUB["Sub Admin (Delegated RBAC)"]
  EMP["Employee"]

  subgraph Velmiq["Velmiq Multi-Tenant LMS & Assessment Platform"]
    UC1(["Provision / Suspend Organizations"])
    UC2(["Platform Audit & Safeguarded Reset"])
    UC3(["Manage Departments & Employee Invites"])
    UC4(["Delegate 24 Granular RBAC Permissions"])
    UC5(["Author Custom Skills & Upload Study Files"])
    UC6(["Create Courses, Universal Tests & Cert Exams"])
    UC7(["View Org / Executive Analytics & Export CSV"])
    UC8(["Activate Account via Email Token"])
    UC9(["Take Universal Diagnostic & Cert Exams"])
    UC10(["Receive Groq AI Gap Plan & Auto-Enrollments"])
    UC11(["Study Videos, Files & Pass Course Mastery Test"])
    UC12(["Download 80%+ Certificate & Play Skill Arena"])
  end

  SA --> UC1
  SA --> UC2
  OA --> UC3
  OA --> UC4
  OA --> UC5
  OA --> UC6
  OA --> UC7
  SUB -.->|"per granted permission"| UC3
  SUB -.->|"per granted permission"| UC5
  SUB -.->|"per granted permission"| UC6
  SUB -.->|"per granted permission"| UC7
  EMP --> UC8
  EMP --> UC9
  EMP --> UC10
  EMP --> UC11
  EMP --> UC12
```
*Figure 10.2: Updated Use Case Diagram Including Dynamic LMS Studio & Groq Skill-Gap Coaching.*

---

## 10.2 Class Diagram (Core Domain Model)

![Velmiq Domain Class Diagram](../diagram/04_velmiq_uml_class.png)  
*Figure 10.3: Core Velmiq Domain Class Architecture.*

```mermaid
classDiagram
  class Organization {
    +UUID id
    +String name
    +String organization_code
    +String official_email
    +String status
  }
  class User {
    +UUID id
    +UUID organization_id
    +String full_name
    +String email
    +String employee_id
    +String role
    +String status
    +Boolean is_verified
  }
  class OrganizationCompetency {
    +UUID id
    +UUID organization_id
    +String key
    +String label
    +String category
  }
  class LearningMaterial {
    +UUID id
    +UUID organization_id
    +UUID module_id
    +String title
    +String file_name
    +Integer size_bytes
    +Bytes content_bytes
  }
  class TrainingModule {
    +UUID id
    +UUID organization_id
    +String title
    +String competency_key
    +JSON lessons_json
    +JSON quiz_json
    +Integer xp_reward
  }
  class Assessment {
    +UUID id
    +UUID organization_id
    +String title
    +Float passing_score
    +Boolean is_universal
    +String target_competency_key
  }
  class AssessmentAttempt {
    +UUID id
    +UUID assessment_id
    +UUID user_id
    +Float total_score
    +JSON competency_scores_json
    +JSON ai_analysis_json
  }
  class LearningRecommendation {
    +UUID id
    +UUID user_id
    +String competency_key
    +UUID recommended_module_id
    +UUID recommended_assessment_id
    +String ai_provider
    +String priority
  }
  class EmployeeSkillSnapshot {
    +UUID id
    +UUID user_id
    +Float velmiq_score
    +JSON competency_scores_json
    +Integer assessment_count
  }

  Organization "1" --> "*" User : owns
  Organization "1" --> "*" OrganizationCompetency : defines
  Organization "1" --> "*" Assessment : hosts
  Organization "1" --> "*" TrainingModule : hosts
  TrainingModule "1" --> "*" LearningMaterial : attaches
  Assessment "1" --> "*" AssessmentAttempt : records
  User "1" --> "*" AssessmentAttempt : submits
  User "1" --> "*" LearningRecommendation : receives
  User "1" --> "*" EmployeeSkillSnapshot : tracks
  LearningRecommendation "*" --> "0..1" TrainingModule : suggests
  LearningRecommendation "*" --> "0..1" Assessment : targets
```
*Figure 10.4: Extended Domain Class Diagram Covering Custom Skills, Files, Universal Tests & Groq Recommendations.*

---

## 10.3 Sequence Diagrams

![Velmiq Assessment and Gap Flow Sequence Diagram](../diagram/05_velmiq_uml_sequence.png)  
*Figure 10.5: Assessment, Grading, and Course Assignment Sequence.*

### Sequence 10.3.1 — Authentication & First-Party Cookie Session Setup
```mermaid
sequenceDiagram
  actor User
  participant SPA as React SPA
  participant Proxy as Cloudflare /api Proxy
  participant API as FastAPI Auth Router
  participant DB as PostgreSQL (users, user_sessions)

  User->>SPA: Enter email/employee_id & password
  SPA->>Proxy: POST /api/auth/login
  Proxy->>API: Forward HTTPS request + client IP
  API->>DB: Lookup user & verify Argon2id password hash
  DB-->>API: Valid active user + org metadata
  API->>DB: Insert user_sessions (HMAC token & CSRF hashes)
  API-->>Proxy: 200 OK + Set-Cookie (velmiq_session, velmiq_csrf)
  Proxy-->>SPA: Strip Domain= from Set-Cookie (first-party)
  SPA-->>User: Redirect by role (/employee, /org, /subadmin, /superadmin)
```

### Sequence 10.3.2 — Universal Assessment Submission, Groq AI Analysis & Auto-Enrollment
```mermaid
sequenceDiagram
  actor Emp as Employee
  participant UI as EmployeeAssessmentsPage
  participant API as FastAPI (/attempts/{id}/submit)
  participant Rubric as Deterministic Rubric Engine
  participant Groq as Groq API (llama-3.3-70b-versatile)
  participant DB as PostgreSQL (Force RLS)

  Emp->>UI: Submit Universal Entry Diagnostic answers
  UI->>API: POST /api/learning/attempts/{id}/submit + X-CSRF-Token
  API->>Rubric: Grade mcq, multi_select & typing rubric_groups
  Rubric-->>API: Exact per-question & per-competency % scores
  API->>DB: Save AssessmentResponse + EmployeeSkillSnapshot
  API->>Groq: Send scores, missed prompts & org courses/exams JSON
  alt Groq Available (GROQ_API_KEY set)
    Groq-->>API: Strict JSON gap diagnosis & recommended IDs
  else Key Unset or Timeout/Error
    API->>API: Run _deterministic_gap_analysis fallback
  end
  API->>DB: Validate IDs, save ai_analysis_json, auto-enroll ModuleAssignment & AssessmentAssignment
  API-->>UI: 200 OK (full review + AI gap plan + course/exam links)
  UI-->>Emp: Display "Analyzed by Velmiq AI Coach (Groq)" + Open Course buttons
```

---

## 10.4 Activity Diagrams

![Velmiq Learner Activity Diagram](../diagram/06_velmiq_uml_activity.png)  
*Figure 10.6: End-to-End Learner Assessment-to-Certification Activity Flow.*

### Activity 10.4.1 — Org Admin Custom LMS Authoring Workflow
```mermaid
flowchart TD
  Start([Org Admin Opens LMS Studio]) --> Tab1[Tab 1: Add Custom Skill e.g. Cloud Security]
  Tab1 --> Tab2[Tab 2: Upload Study Files PDF/TXT/Doc to PostgreSQL]
  Tab2 --> Lessons[Add YouTube/MP4 Videos, Reading Guides & Mastery Quiz]
  Lessons --> SaveMod[Publish Course with Optional Assign All]
  SaveMod --> Tab3{Choose Assessment Type}
  Tab3 -->|Universal Entry Test| Univ[Toggle is_universal=True + Mixed Skill Questions]
  Tab3 -->|Certification Exam| Cert[Set target_competency_key & 80% Pass Gate]
  Univ --> Assign[Auto-Assign to All Active & New Employees]
  Cert --> Assign
  Assign --> Stop([Curriculum Live in Employee Portal])
```

### Activity 10.4.2 — Employee Diagnose → Remediate → Certify Lifecycle
```mermaid
flowchart TD
  Start([Employee Activates Account]) --> Dash[Overview Banner Highlights Pending Universal Test]
  Dash --> Take[Complete Mixed mcq / multi_select / typing Test]
  Take --> Eval[Deterministic Grading + Groq AI Skill-Gap Report]
  Eval --> Check{Any Skill Score < 80%?}
  Check -->|Yes| Enroll[Auto-Enrolled in Priority Gap Courses + Cert Exams]
  Enroll --> Study[Watch Video, Read Notes, Download Study PDF, Pass Mastery Quiz >=60%]
  Study --> Exam[Take Matching Certification Exam]
  Check -->|No| Exam
  Exam --> PassGate{Exam Score >= 80%?}
  PassGate -->|Yes| Unlock([Unlock Printable Certificate VLM-... & Gold Badge])
  PassGate -->|No| Retry[Review Rubric Feedback & Retake Exam]
  Retry --> Exam
```
