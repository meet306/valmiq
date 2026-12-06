import api, { setCsrfToken } from './api';

export async function fetchLoginOrganizations() {
  const { data } = await api.get('/api/auth/organizations');
  return data;
}

export async function loginOrganizationUser(payload) {
  const { data } = await api.post('/api/auth/login', payload);
  setCsrfToken(data.csrf_token);
  return data;
}

export async function loginSuperadmin(payload) {
  const { data } = await api.post('/api/auth/superadmin/login', payload);
  setCsrfToken(data.csrf_token);
  return data;
}

export async function logoutUser() {
  try {
    await api.post('/api/auth/logout');
  } finally {
    setCsrfToken('');
  }
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/api/auth/me');
  setCsrfToken(data.csrf_token);
  return data;
}

export async function verifyInvitationToken(token) {
  const { data } = await api.get('/api/auth/invitation/verify', {
    params: { token },
  });
  return data;
}

export async function acceptInvitation(payload) {
  const { data } = await api.post('/api/auth/accept-invitation', payload);
  return data;
}

export async function resendInvitation(invitationId) {
  const { data } = await api.post(`/api/invitations/${invitationId}/resend`);
  return data;
}

export async function requestForgotPassword(payload) {
  const { data } = await api.post('/api/auth/forgot-password', payload);
  return data;
}

export async function verifyResetPasswordToken(token) {
  const { data } = await api.get('/api/auth/reset-password/verify', {
    params: { token },
  });
  return data;
}

export async function resetPassword(payload) {
  const { data } = await api.post('/api/auth/reset-password', payload);
  return data;
}

export async function changePassword(payload) {
  const { data } = await api.post('/api/auth/change-password', payload);
  return data;
}
