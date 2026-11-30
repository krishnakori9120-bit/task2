export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function requestJson(url, { token, headers, ...options } = {}) {
  let response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...options,
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach backend API server. Make sure npm.cmd run dev:api is running.'
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      response.status,
      'INVALID_RESPONSE',
      'Backend API returned a non-JSON response.'
    );
  }

  if (!response.ok || payload?.ok === false) {
    const err = payload?.error ?? {};
    throw new ApiError(
      response.status,
      err.code ?? 'API_ERROR',
      err.message ?? `Request failed with status ${response.status}.`,
      err.details ?? null
    );
  }

  return payload;
}

export function fetchHealth() {
  return requestJson('/api/health');
}

export function fetchMe(token) {
  return requestJson('/api/auth/me', { token });
}

export function updateUserProfile(token, updates) {
  return requestJson('/api/auth/profile', {
    method: 'PATCH',
    token,
    body: JSON.stringify(updates),
  });
}

export function fetchUsers(token) {
  return requestJson('/api/auth/users', { token });
}

export function updateUserRole(token, uid, role, department) {
  return requestJson(`/api/auth/users/${encodeURIComponent(uid)}/role`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ role, department }),
  });
}

export function fetchGrievances(token, { limit = 50 } = {}) {
  return requestJson(`/api/grievances?limit=${encodeURIComponent(limit)}`, {
    token,
  });
}

export function createGrievance(token, grievanceInput) {
  return requestJson('/api/grievances', {
    method: 'POST',
    token,
    body: JSON.stringify(grievanceInput),
  });
}

export function updateGrievanceAdmin(token, grievanceId, updates) {
  return requestJson(`/api/grievances/${encodeURIComponent(grievanceId)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(updates),
  });
}

export function fetchClusters(token, { limit = 50 } = {}) {
  return requestJson(`/api/clusters?limit=${encodeURIComponent(limit)}`, {
    token,
  });
}

export function updatePreventiveActionStatus(token, actionId, status) {
  return requestJson(`/api/actions/${encodeURIComponent(actionId)}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ status }),
  });
}

export function fetchDepartments(token) {
  return requestJson('/api/departments', { token });
}

export function createDepartment(token, payload) {
  return requestJson('/api/departments', {
    method: 'POST',
    token,
    body: JSON.stringify(payload),
  });
}

export function fetchNotifications(token) {
  return requestJson('/api/notifications', { token });
}

export function markNotificationRead(token, notificationId) {
  return requestJson(`/api/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PATCH',
    token,
  });
}

export function fetchAnalyticsSummary(token) {
  return requestJson('/api/analytics/summary', { token });
}

export function analyzeGrievanceWithAi(token, grievanceId) {
  return requestJson(
    `/api/ai/analyze-grievance/${encodeURIComponent(grievanceId)}`,
    {
      method: 'POST',
      token,
    }
  );
}

export function approveAiRecommendation(token, grievanceId) {
  return requestJson(
    `/api/ai/approve-recommendation/${encodeURIComponent(grievanceId)}`,
    {
      method: 'POST',
      token,
    }
  );
}

export function askAiInsights(token, question) {
  return requestJson('/api/ai/insights', {
    method: 'POST',
    token,
    body: JSON.stringify({ question }),
  });
}
