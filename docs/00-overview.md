# VELMIQ 

AI Skills Assessment & Development Platform 

#### Capstone Project – I Report 

Submitted as Partial Fulfilment of Master of Computer Applications (Semester – I) 

#### Developed By (Group 08) 

|Enrollment Number|Student Name|
|---|---|
|202600719010103|Patel Meet Rajendrabhai|
|202600719010090|Mujavadiya Shreya Kuldeep|
|202600719010102|Patel Heer Hiteshbhai|
|202600719010113|Sisodiya Adityarajsinh Sajjansinh|
|202600719010117|Suthar Rudra Narendrabhai|

#### Under Guidance of 

Ms. Krupa Shah, Internal Guide Dr. Devarshi Mehta, Project Coordinator 

Dr. Harshal Arolkar, Head, PG Programme 

Faculty of Computer Applications & Information Technology (FCAIT) GLS University, Ahmedabad – 380 006, Gujarat, India Academic Year: 2026–2027 

Live Application: https://valmiq.pages.dev/ GitHub Repository: https://github.com/meet306/valmiq

## CERTIFICATE REFERENCE 

The signed institutional certificate for Group 08 ("VELMIQ: AI Skills Assessment & Development Platform", dated January 8, 2027) is preserved at Certificate.pdf . For college portal submission, export/attach a copy named GrpNo_08_College_Certificate.pdf . 

## ACKNOWLEDGEMENT 

We express our sincere gratitude to GLS University and the Faculty of Computer Applications & Information Technology (FCAIT) for providing the academic environment, computing infrastructure, and guidance required to design, implement, test, and deploy our Capstone Project – I. 

We are especially grateful to our Internal Guide, Ms. Krupa Shah, for her continuous mentorship, constructive feedback, and architectural guidance throughout the planning, database modeling, security design, testing, and documentation of Velmiq. We also extend our sincere thanks to Dr. Devarshi Mehta (Project Coordinator) and Dr. Harshal Arolkar (Head, PG Programme) for their leadership, coordination, and support. 

We also appreciate the collaboration among all Group 08 team members and classmates whose constructive peer reviews helped refine the diagnostic workflows, user experience, and analytical clarity of the platform. Building Velmiq provided deep hands-on experience in multi-tenant PostgreSQL architecture, FastAPI engineering, hybrid AI integration, automated test verification, and cloud deployment. 

With Thanks to All — Group 08 

## ABSTRACT 

Velmiq: AI Skills Assessment & Development Platform is a multi-tenant enterprise Learning Management, Skill-Gap Diagnosis, and Certification platform engineered to eliminate the inefficiency of generic "one-size-fits-all" workplace training. Traditional training portals assign identical video playlists to every employee regardless of prior knowledge, rely almost exclusively on shallow multiple-choice quizzes, and distort leadership reporting with vanity metrics such as mixing participation points with actual skill mastery or averaging unassessed employees as 0% . 

Velmiq solves these problems through a closed-loop Diagnose → Remediate → Certify workflow powered by a modern full-stack architecture: React 18, Vite 6, and Tailwind CSS 3 on the frontend (hosted on Cloudflare Pages with a same-origin Cloudflare Worker /api/* cookie proxy), Python 3.11 and FastAPI on the backend (deployed via Docker on Render), and a 25-table PostgreSQL schema protected at the storage layer by ENABLE + FORCE ROW LEVEL SECURITY (RLS).

Unlike fixed-syllabus platforms, Velmiq includes a domain-agnostic Organization LMS Studio enabling Organization Administrators and permitted Sub-Admins to define custom skills in any subject area (engineering, cloud security, compliance, sales, or AI), upload downloadable study files ( PDF , TXT , MD , DOCX , PPTX , CSV persisted in PostgreSQL), build multi-lesson courses combining YouTube/MP4 videos and reading guides, and publish Universal Entry Tests ( is_universal = true ) alongside Certification Exams ( >= 80% threshold). When an employee submits an assessment, Velmiq grades multiple-choice, multi-select, and hands-on typing prompts deterministically using rubric groups and forbidden-pattern checks, then invokes a hybrid Groq LLM ( llama-3.3-70b-versatile ) + deterministic fallback engine to diagnose missed concepts, explain skill gaps, generate a personalized study roadmap, and automatically enroll the employee in matching courses and certification exams. Passing a certification exam at 80%+ unlocks a verifiable certificate ( VLM-... ) and achievement badges. All core security boundaries, RBAC anti-escalation rules, deterministic grading rubrics, multi-tenant RLS isolation, and Groq fallback behaviors are verified by 33 automated pytest integration tests. 

Keywords: Multi-Tenant LMS, Skill-Gap Diagnosis, FastAPI, PostgreSQL Row-Level Security, React 18, Deterministic Rubric Grading, Groq LLM API, Enterprise Certification, Role-Based Access Control. 

## TABLE OF CONTENTS (INDEX) 

|Sr. No.|Chapter / Document|Focus Area|
|---|---|---|
|1|1. Introduction|Background, motivation, purpose, audience, report<br>structure|
|2|2. Project Definition|Problem statement, objectives, scope, assumptions,<br>deliverables|
|3|3. Project Profile|Academic metadata, team Group 08, tech stack, live &<br>GitHub URLs|
|4|4. Tools and Technology|Stack justification, libraries, environment variables,<br>deployment setup|
|5|5. Feasibility Study|Technical, economic, operational, 14-week schedule,<br>legal & risk matrix|
|6|6. Modules of the System|Complete module catalogue and exact FastAPI endpoint<br>inventory|
|7|7. Features of the System|Role-by-role functional capabilities, LMS studio, Groq AI<br>& security|
|8|8. Users of the System|4 system roles, 24 granular RBAC permissions & anti-<br>escalation matrix|
|9|9. Architecture Diagram|Layered system architecture, Cloudflare cookie proxy,<br>Groq hybrid flow|
|10|10. UML Diagrams|Use Case, Class, Sequence, and Activity diagrams|
|11|11. Database Design|PostgreSQL RLS schema, ER view & complete 25-table<br>Data Dictionary|
|12|12. GUI Design|Frontend route inventory & structured screen<br>specifications|
|13|13. MIS Reports Design|Organization/Executive dashboards, Groq study plans,<br>CSV exports & audits|
|14|14. Conclusion and Future Scope|Summary, objectives achieved, testing overview,<br>limitations & roadmap|
|15|15. Security and Testing|Deep-dive on RLS isolation, Argon2/HMAC/CSRF & 33<br>pytestcases|

## Files in this set

- [01-introduction.md](01-introduction.md)
- [02-project-definition-and-profile.md](02-project-definition-and-profile.md)
- [04-tools-and-technology.md](04-tools-and-technology.md)
- [05-feasibility-study.md](05-feasibility-study.md)
- [06-modules-and-api.md](06-modules-and-api.md)
- [07-features.md](07-features.md)
- [08-users-and-permissions.md](08-users-and-permissions.md)
- [09-architecture.md](09-architecture.md)
- [10-uml-diagrams.md](10-uml-diagrams.md)
- [11-database-design.md](11-database-design.md)
- [12-gui-design.md](12-gui-design.md)
- [13-mis-reports.md](13-mis-reports.md)
- [14-conclusion-and-future-scope.md](14-conclusion-and-future-scope.md)
- [15-security-and-testing.md](15-security-and-testing.md)
