## 12. GUI Design 

Velmiq enforces a high-contrast light enterprise visual design ( #FFFFFF surfaces on #F8FAFC slate canvas, #0F172A headings, #2563EB primary accent) paired with responsive navigation across desktop and mobile viewports. 

### 12.1 Complete Screen & Route Inventory 

|Role Scope|Route Path|Screen Component & Primary Function|
|---|---|---|
|Public|/ ,<br>/login ,<br>/forgot-password ,<br>/reset-password , /accept-invitation|LandingPage(interactive workbench & simulator), unified sign-in, password reset & email activation|
|Superadmin|/superadmin , /organizations , /organizations/new ,<br>/audit-logs ,<br>/settings|Platform KPIs, org provisioning + auto-seeding, status controls, audit trail & safeguarded reset|
|Org / Sub<br>Admin|/org ,<br>/org/analytics ,<br>/org/executive|Tenant readiness overview, Organization<br>Intelligence & Executive pre/post ROI scorecard|
|Org / Sub<br>Admin|/org/learning|4-Tab LMS Studio:Skills Catalog, Course &<br>File Studio, Universal & Exam Builder, Library &<br>Assign|
|Org / Sub<br>Admin|/org/employees ,<br>/org/subadmins ,<br>/org/departments ,<br>/org/audit-logs|Employee directory, individual drill-downs, 24-<br>permission delegation grid, department CRUD &<br>audits|
|Employee|/employee|Dynamic Next-Step Banner, KPI tiles,Groq AI<br>Study Plan& Dynamic Skill Grid|
|Employee|/employee/assessments|Universal Entry Tests, Certification Exams<br>(<br>80%+ ), Exam Runner & Groq AI Attempt<br>Review|
|Employee|/employee/courses|5-Step Course Studio: Video, Reading &<br>Downloadable Files, Case Study, Checklist &<br>Mastery Test|
|Employee|/employee/certificates ,<br>/arena ,<br>/leaderboard ,<br>/profile|Printable certificates (<br>VLM-... ), Badge Vault, 6<br>drills, employee-only podium & profile settings|

### 12.2 Public Interface 

12.2.1 Landing Page ( / ) 

![Figure 12.1](images/fig-12-1-landing.png)

Figure 12.1: Public Landing Page ( / ) — Hero & Interactive Team AI Score Report Preview. 

##### 12.2.2 Sign-In Page ( /login ) 

![Figure 12.2](images/fig-12-2-login.png)

Figure 12.2: Unified Login Screen ( /login ).

### 12.3 Employee Portal Flow 

12.3.1 Employee Overview Dashboard ( /employee ) 

![Figure 12.3](images/fig-12-3-dashboard.png)

Figure 12.3: Employee Overview Dashboard ( /employee ) — Next-Step Banner, KPI Tiles & Personalized Skill-Gap Study Plan. 

##### 12.3.2 Baseline & Certification Exams ( /employee/assessments ) 

![Figure 12.4](images/fig-12-4-exams.png)

Figure 12.4: Baseline & Certification Exams ( /employee/assessments ).

##### 12.3.3 Attempt Review & Rubric Feedback 

![Figure 12.5](images/fig-12-5-attempt-review.png)

Figure 12.5: Attempt Review with Writing Rubric Breakdown, Missing Criteria & Strong Answer Example. 

##### 12.3.4 Video Courses & Skill Tests ( /employee/courses ) 

![Figure 12.6](images/fig-12-6-courses.png)

Figure 12.6: Video Courses & Skill Tests ( /employee/courses ) — Priority Gap Courses First.

##### 12.3.5 Certificates & Badge Vault ( /employee/certificates ) 

![Figure 12.7](images/fig-12-7-certificate.png)

Figure 12.7: Printable Verified Certificate ( VLM-338C2EAE ) & Badge Vault ( /employee/certificates ). 

##### 12.3.6 Skill Arena & Team Leaderboard 

![Figure 12.8a](images/fig-12-8a-arena.png)

Figure 12.8a: Skill Arena — Quick 2-Minute AI Practice Drills ( /employee/arena ).

![Figure 12.8b](images/fig-12-8b-leaderboard.png)

Figure 12.8b: Team Leaderboard — Employees-Only Standings ( /employee/leaderboard ). 

##### 12.3.7 Profile & Account Settings ( /employee/profile ) 

![Figure 12.9](images/fig-12-9-profile.png)

Figure 12.9: Unified Employee Profile & Security Settings ( /employee/profile ).

### 12.4 Organization Admin & Sub-Admin Interface 

12.4.1 Learning Management Studio ( /org/learning ) 

![Figure 12.10](images/fig-12-10-lms-studio.png)

Figure 12.10: Organization Admin 4-Tab Learning Management Studio ( /org/learning ). 

##### 12.4.2 Organization Intelligence & Analytics ( /org/analytics ) 

![Figure 12.11](images/fig-12-11-analytics.png)

Figure 12.11: Organization Intelligence & Eight-Skill Competency Analytics ( /org/analytics ).

12.4.3 Sub-Admin RBAC Permission Delegation ( /org/subadmins/new ) 

![Figure 12.12](images/fig-12-12-subadmin.png)

Figure 12.12: Sub-Admin Onboarding & Granular RBAC Permission Matrix ( /org/subadmins/new ). 

### 12.5 Superadmin Interface 

12.5.1 Platform Overview Console ( /superadmin ) 

![Figure 12.13](images/fig-12-13-superadmin.png)

Figure 12.13: Superadmin Platform Overview & Multi-Tenant Intelligence Console ( /superadmin ).
