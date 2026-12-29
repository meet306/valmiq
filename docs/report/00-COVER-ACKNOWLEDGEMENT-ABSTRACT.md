# VELMIQ
### AI Skills Assessment & Development Platform

**Capstone Project – I Report**

Submitted as Partial Fulfilment of  
**Master of Computer Applications (Semester – I)**

---

## Developed By (Group 08)

| Enrollment Number | Student Name |
|---|---|
| `202600719010102` | **Patel Heer Hiteshbhai** |
| `202600719010090` | **Mujavadiya Shreya Kuldeep** |
| `202600719010103` | **Patel Meet Rajendrabhai** |
| `202600719010113` | **Sisodiya Adityarajsinh Sajjansinh** |
| `202600719010117` | **Suthar Rudra Narendrabhai** |

**Under Guidance of**  
**Ms. Krupa Shah**, Internal Guide  
**Dr. Devarshi Mehta**, Project Coordinator  
**Dr. Harshal Arolkar**, Head, PG Programme  

Faculty of Computer Applications & Information Technology (FCAIT)  
**GLS University**, Ahmedabad – 380 006, Gujarat, India  
Academic Year: **2026–2027**  

---

## CERTIFICATE REFERENCE

The signed institutional certificate for **Group 08** (*"VELMIQ: AI Skills Assessment & Development Platform"*, dated **January 8, 2027**) is preserved at [Certificate.pdf](../Certificate.pdf). For college portal submission, export/attach a copy named `GrpNo_08_College_Certificate.pdf`.

---

## ACKNOWLEDGEMENT

We express our sincere gratitude to **GLS University** and the **Faculty of Computer Applications & Information Technology (FCAIT)** for providing the academic environment, computing infrastructure, and guidance required to design, implement, test, and deploy our Capstone Project – I.

We are especially grateful to our Internal Guide, **Ms. Krupa Shah**, for her continuous mentorship, constructive feedback, and architectural guidance throughout the planning, database modeling, security design, testing, and documentation of **Velmiq**. We also extend our sincere thanks to **Dr. Devarshi Mehta** (Project Coordinator) and **Dr. Harshal Arolkar** (Head, PG Programme) for their leadership, coordination, and support.

We also appreciate the collaboration among all Group 08 team members and classmates whose constructive peer reviews helped refine the diagnostic workflows, user experience, and analytical clarity of the platform. Building Velmiq provided deep hands-on experience in multi-tenant PostgreSQL architecture, FastAPI engineering, hybrid AI integration, automated test verification, and cloud deployment.

**With Thanks to All — Group 08**

---

## ABSTRACT

**Velmiq: AI Skills Assessment & Development Platform** is a multi-tenant enterprise Learning Management, Skill-Gap Diagnosis, and Certification platform engineered to eliminate the inefficiency of generic "one-size-fits-all" workplace training. Traditional training portals assign identical video playlists to every employee regardless of prior knowledge, rely almost exclusively on shallow multiple-choice quizzes, and distort leadership reporting with vanity metrics such as mixing participation points with actual skill mastery or averaging unassessed employees as `0%`.

Velmiq solves these problems through a closed-loop **Diagnose → Remediate → Certify** workflow powered by a modern full-stack architecture: **React 18, Vite 6, and Tailwind CSS 3** on the frontend (hosted on **Cloudflare Pages** with a same-origin Cloudflare Worker `/api/*` cookie proxy), **Python 3.11 and FastAPI** on the backend (deployed via Docker on **Render**), and a **25-table PostgreSQL schema** protected at the storage layer by **`ENABLE` + `FORCE ROW LEVEL SECURITY` (RLS)**.

Unlike fixed-syllabus platforms, Velmiq includes a **domain-agnostic Organization LMS Studio** enabling Organization Administrators and permitted Sub-Admins to define custom skills in any subject area (engineering, cloud security, compliance, sales, or AI), upload downloadable study files (`PDF`, `TXT`, `MD`, `DOCX`, `PPTX`, `CSV` persisted in PostgreSQL), build multi-lesson courses combining YouTube/MP4 videos and reading guides, and publish **Universal Entry Tests** (`is_universal = true`) alongside **Certification Exams** (`>= 80%` threshold). When an employee submits an assessment, Velmiq grades multiple-choice, multi-select, and hands-on typing prompts deterministically using rubric groups and forbidden-pattern checks, then invokes a hybrid **Groq LLM (`llama-3.3-70b-versatile`) + deterministic fallback** engine to diagnose missed concepts, explain skill gaps, generate a personalized study roadmap, and automatically enroll the employee in matching courses and certification exams. Passing a certification exam at `80%+` unlocks a verifiable certificate (`VLM-...`) and achievement badges. All core security boundaries, RBAC anti-escalation rules, deterministic grading rubrics, multi-tenant RLS isolation, and Groq fallback behaviors are verified by **33 automated `pytest` integration tests**.

**Keywords:** Multi-Tenant LMS, Skill-Gap Diagnosis, FastAPI, PostgreSQL Row-Level Security, React 18, Deterministic Rubric Grading, Groq LLM API, Enterprise Certification, Role-Based Access Control.

---

## TABLE OF CONTENTS (INDEX)

| Sr. No. | Chapter / Document | Focus Area |
|---|---|---|
| 1 | [01-INTRODUCTION.md](01-INTRODUCTION.md) | Background, motivation, purpose, audience, report structure |
| 2 | [02-PROJECT-DEFINITION.md](02-PROJECT-DEFINITION.md) | Problem statement, objectives, scope, assumptions, deliverables |
| 3 | [03-PROJECT-PROFILE.md](03-PROJECT-PROFILE.md) | Academic metadata, team Group 08, tech stack, live & GitHub URLs |
| 4 | [04-TOOLS-AND-TECHNOLOGY.md](04-TOOLS-AND-TECHNOLOGY.md) | Stack justification, libraries, environment variables, deployment setup |
| 5 | [05-FEASIBILITY-STUDY.md](05-FEASIBILITY-STUDY.md) | Technical, economic, operational, 14-week schedule, legal & risk matrix |
| 6 | [06-MODULES-OF-THE-SYSTEM.md](06-MODULES-OF-THE-SYSTEM.md) | Complete module catalogue and exact FastAPI endpoint inventory |
| 7 | [07-FEATURES-OF-THE-SYSTEM.md](07-FEATURES-OF-THE-SYSTEM.md) | Role-by-role functional capabilities, LMS studio, Groq AI & security |
| 8 | [08-USERS-OF-THE-SYSTEM.md](08-USERS-OF-THE-SYSTEM.md) | 4 system roles, 25 granular RBAC permissions & anti-escalation matrix |
| 9 | [09-ARCHITECTURE-DIAGRAM.md](09-ARCHITECTURE-DIAGRAM.md) | Layered system architecture, Cloudflare cookie proxy, Groq hybrid flow |
| 10 | [10-UML-DIAGRAMS.md](10-UML-DIAGRAMS.md) | Use Case, Class, Sequence, and Activity diagrams (images + Mermaid) |
| 11 | [11-DATABASE-DESIGN.md](11-DATABASE-DESIGN.md) | PostgreSQL RLS schema, ER view & complete 25-table Data Dictionary |
| 12 | [12-GUI-DESIGN.md](12-GUI-DESIGN.md) | Frontend route inventory & structured screen specifications |
| 13 | [13-MIS-REPORTS-DESIGN.md](13-MIS-REPORTS-DESIGN.md) | Organization/Executive dashboards, Groq study plans, CSV exports & audits |
| 14 | [14-CONCLUSION-AND-FUTURE-SCOPE.md](14-CONCLUSION-AND-FUTURE-SCOPE.md) | Summary, objectives achieved, testing overview, limitations & roadmap |
| 15 | [15-SECURITY-AND-TESTING.md](15-SECURITY-AND-TESTING.md) | Deep-dive on RLS isolation, Argon2/HMAC/CSRF & 33 `pytest` cases |
