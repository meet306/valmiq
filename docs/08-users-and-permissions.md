## 8. Users of the System 

### 8.1 System Roles Overview 

|Role Constant|Tenant Scope|Primary Responsibilities|Workspace|
|---|---|---|---|
|SUPERADMIN|Global (<br>null )|Provisions/suspends orgs, reviews<br>platform metrics & audit logs, executes<br>safeguarded reset.|/superadmin|
|ORGANIZATION_ADMIN|Single Org|Full tenant owner: departments, IAM, 24<br>RBAC permissions, LMS Studio, analytics<br>& CSV exports.|/org|
|SUB_ADMIN|Single Org|Delegated lead dynamically scoped by<br>granted rows in<br>user_permissions .|/subadmin|
|EMPLOYEE|Single Org|Takes diagnostics & exams, studies<br>courses/files, earns certificates & XP<br>badges.|/employee|

### 8.2 Granular RBAC Permission Catalog (24 Permissions) 

|Group|Permission Keys|
|---|---|
|EMPLOYEE|employee.view ,<br>employee.create ,<br>employee.update ,<br>employee.activate , employee.deactivate|
|SUB_ADMIN|subadmin.view ,<br>subadmin.create ,<br>subadmin.update ,<br>subadmin.deactivate|
|DEPARTMENT|department.view ,<br>department.create ,<br>department.update , department.delete|
|REPORTS|reports.view ,<br>reports.export ,<br>reports.executive|
|ASSESSMENT|assessment.view ,<br>assessment.assign ,<br>assessment.manage|
|TRAINING|training.view ,<br>training.assign ,<br>training.manage|
|ORGANIZATION|organization.view ,<br>organization.update|

Anti-Escalation Safeguards: A SUB_ADMIN holding subadmin.update cannot modify their own permission set ( 403 Forbidden ) and cannot grant any permission they do not personally hold. No tenant user can self-assign ORGANIZATION_ADMIN or cross tenant boundaries.
