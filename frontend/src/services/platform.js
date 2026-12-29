import api from './api';

// Superadmin endpoints
export async function fetchSuperadminDashboard() {
  const { data } = await api.get('/api/superadmin/dashboard');
  return data;
}

export async function resetAllPlatformData(payload) {
  const { data } = await api.post('/api/superadmin/platform-reset', payload);
  return data;
}

export async function fetchOrganizations(params) {
  const { data } = await api.get('/api/superadmin/organizations', { params });
  return data;
}

export async function createOrganization(payload) {
  const { data } = await api.post('/api/superadmin/organizations', payload);
  return data;
}

export async function fetchOrganizationDetail(orgId) {
  const { data } = await api.get(`/api/superadmin/organizations/${orgId}`);
  return data;
}

export async function updateOrganization(orgId, payload) {
  const { data } = await api.patch(`/api/superadmin/organizations/${orgId}`, payload);
  return data;
}

export async function updateOrganizationStatus(orgId, status) {
  const { data } = await api.patch(`/api/superadmin/organizations/${orgId}/status`, {
    status,
  });
  return data;
}

// Organization-scoped endpoints
export async function fetchOrgDashboard() {
  const { data } = await api.get('/api/organization/dashboard');
  return data;
}

export async function fetchOwnOrganization() {
  const { data } = await api.get('/api/organization');
  return data;
}

export async function updateOwnOrganization(payload) {
  const { data } = await api.patch('/api/organization', payload);
  return data;
}

// Users & Employees
export async function fetchUsers(params) {
  const { data } = await api.get('/api/users', { params });
  return data;
}

export async function createEmployee(payload) {
  const { data } = await api.post('/api/users', payload);
  return data;
}

export async function fetchUserDetail(userId) {
  const { data } = await api.get(`/api/users/${userId}`);
  return data;
}

export async function updateUser(userId, payload) {
  const { data } = await api.patch(`/api/users/${userId}`, payload);
  return data;
}

export async function updateUserStatus(userId, status) {
  const { data } = await api.patch(`/api/users/${userId}/status`, { status });
  return data;
}

export async function fetchOwnProfile() {
  const { data } = await api.get('/api/users/me');
  return data;
}

export async function updateOwnProfile(payload) {
  const { data } = await api.patch('/api/users/me', payload);
  return data;
}

// Sub Admins & Permissions
export async function fetchSubAdmins(params) {
  const { data } = await api.get('/api/subadmins', { params });
  return data;
}

export async function createSubAdmin(payload) {
  const { data } = await api.post('/api/subadmins', payload);
  return data;
}

export async function fetchSubAdminPermissions(userId) {
  const { data } = await api.get(`/api/subadmins/${userId}/permissions`);
  return data;
}

export async function updateSubAdminPermissions(userId, permissions) {
  const { data } = await api.put(`/api/subadmins/${userId}/permissions`, {
    permissions,
  });
  return data;
}

export async function fetchPermissionCatalog() {
  const { data } = await api.get('/api/permissions');
  return data;
}

// Departments
export async function fetchDepartments() {
  const { data } = await api.get('/api/departments');
  return data;
}

export async function createDepartment(payload) {
  const { data } = await api.post('/api/departments', payload);
  return data;
}

export async function updateDepartment(deptId, payload) {
  const { data } = await api.patch(`/api/departments/${deptId}`, payload);
  return data;
}

export async function deleteDepartment(deptId) {
  const { data } = await api.delete(`/api/departments/${deptId}`);
  return data;
}

// Audit Logs
export async function fetchAuditLogs(params) {
  const { data } = await api.get('/api/audit-logs', { params });
  return data;
}

// Learning & Assessments
export async function fetchCompetencies() {
  const { data } = await api.get('/api/learning/competencies');
  return data;
}

export async function fetchOrgAssessments() {
  const { data } = await api.get('/api/learning/assessments');
  return data;
}

export async function createOrgAssessment(payload) {
  const { data } = await api.post('/api/learning/assessments', payload);
  return data;
}

export async function createOrgCompetency(payload) {
  const { data } = await api.post('/api/learning/competencies', payload);
  return data;
}

export async function deleteOrgCompetency(compKey) {
  const { data } = await api.delete(`/api/learning/competencies/${encodeURIComponent(compKey)}`);
  return data;
}

export async function fetchOrgMaterials(moduleId) {
  const { data } = await api.get('/api/learning/materials', {
    params: moduleId ? { module_id: moduleId } : undefined,
  });
  return data;
}

export async function uploadOrgMaterial(payload) {
  const { data } = await api.post('/api/learning/materials', payload);
  return data;
}

export async function deleteOrgMaterial(materialId) {
  const { data } = await api.delete(`/api/learning/materials/${materialId}`);
  return data;
}

export async function downloadMaterialBlob(materialId) {
  const response = await api.get(`/api/learning/materials/${materialId}/download`, {
    responseType: 'blob',
  });
  return response.data;
}

export async function assignOrgAssessment(assessmentId, payload) {
  const { data } = await api.post(`/api/learning/assessments/${assessmentId}/assign`, payload);
  return data;
}

export async function assignAllOrgAssessment(assessmentId) {
  const { data } = await api.post(`/api/learning/assessments/${assessmentId}/assign-all`);
  return data;
}

export async function deleteOrgAssessment(assessmentId) {
  const { data } = await api.delete(`/api/learning/assessments/${assessmentId}`);
  return data;
}

export async function fetchOrgModules() {
  const { data } = await api.get('/api/learning/modules');
  return data;
}

export async function createOrgModule(payload) {
  const { data } = await api.post('/api/learning/modules', payload);
  return data;
}

export async function assignOrgModule(moduleId, payload) {
  const { data } = await api.post(`/api/learning/modules/${moduleId}/assign`, payload);
  return data;
}

export async function assignAllOrgModule(moduleId) {
  const { data } = await api.post(`/api/learning/modules/${moduleId}/assign-all`);
  return data;
}

export async function deleteOrgModule(moduleId) {
  const { data } = await api.delete(`/api/learning/modules/${moduleId}`);
  return data;
}

export async function fetchMyAssessments() {
  const { data } = await api.get('/api/learning/my-assessments');
  return data;
}

export async function startMyAssessment(assessmentId) {
  const { data } = await api.post(`/api/learning/assessments/${assessmentId}/start`);
  return data;
}

export async function submitMyAttempt(attemptId, payload) {
  const { data } = await api.post(`/api/learning/attempts/${attemptId}/submit`, payload);
  return data;
}

export async function fetchMyModules() {
  const { data } = await api.get('/api/learning/my-modules');
  return data;
}

export async function startMyModule(assignmentId) {
  const { data } = await api.post(`/api/learning/my-modules/${assignmentId}/start`);
  return data;
}

export async function completeMyModule(assignmentId) {
  const { data } = await api.post(`/api/learning/my-modules/${assignmentId}/complete`);
  return data;
}

export async function completeMyModuleLesson(assignmentId, lessonId) {
  const { data } = await api.post(
    `/api/learning/my-modules/${assignmentId}/lessons/${encodeURIComponent(lessonId)}/complete`
  );
  return data;
}

export async function submitMyModuleQuiz(assignmentId, payload) {
  const body = Array.isArray(payload) ? { answers: payload } : payload;
  const { data } = await api.post(`/api/learning/my-modules/${assignmentId}/quiz`, body);
  return data;
}

export async function fetchAttemptReview(attemptId) {
  const { data } = await api.get(`/api/learning/attempts/${attemptId}/review`);
  return data;
}

export async function fetchLeaderboard() {
  const { data } = await api.get('/api/learning/leaderboard');
  return data;
}

export async function seedOrgCurriculum() {
  const { data } = await api.post('/api/learning/seed-curriculum');
  return data;
}

export async function recordGameAttempt(payload) {
  const { data } = await api.post('/api/learning/games/record', payload);
  return data;
}

export async function updateRecommendationStatus(recId, status) {
  const { data } = await api.patch(`/api/learning/recommendations/${recId}`, { status });
  return data;
}

// Analytics & Intelligence
export async function fetchMyAnalytics(params) {
  const { data } = await api.get('/api/analytics/employee/me', { params });
  return data;
}

export async function fetchOrganizationAnalytics(params) {
  const { data } = await api.get('/api/analytics/organization', { params });
  return data;
}

export async function fetchExecutiveAnalytics(params) {
  const { data } = await api.get('/api/analytics/executive', { params });
  return data;
}

export async function fetchEmployeeAnalyticsForAdmin(userId, params) {
  const { data } = await api.get(`/api/analytics/employees/${userId}`, { params });
  return data;
}

export async function fetchOrganizationActivities(params) {
  const { data } = await api.get('/api/analytics/activity', { params });
  return data;
}

export async function downloadAnalyticsCsv(params) {
  const response = await api.get('/api/analytics/export', {
    params,
    responseType: 'blob',
  });
  return response.data;
}

export async function fetchSuperadminPlatformAnalytics() {
  const { data } = await api.get('/api/analytics/platform');
  return data;
}
