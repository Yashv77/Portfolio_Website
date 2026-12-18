const TOKEN_STORAGE_KEY = 'yp_admin_token';

function resolveApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim()) {
    return envUrl.trim().replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'yashv.space' || host === 'www.yashv.space') {
      return ''; // Same-origin proxy via Nginx
    }
  }
  return 'https://api.yashv.space';
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getStoredAdminToken() {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredAdminToken(token) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

async function request(path, { method = 'GET', body = undefined, isForm = false } = {}) {
  const headers = {};
  const token = getStoredAdminToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  let payload = body;
  if (body !== undefined && !isForm) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: payload,
    credentials: 'include',
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detailMsg = Array.isArray(data?.details) ? ` (${data.details.join('; ')})` : '';
    throw new Error((data?.error || `Request failed (${res.status})`) + detailMsg);
  }
  return data;
}

export async function fetchPortfolio() {
  return request('/api/portfolio');
}

export async function saveFullPortfolio(content, summary = 'Saved inline edits from Admin UI') {
  return request('/api/portfolio', {
    method: 'PUT',
    body: { content, summary },
  });
}

export async function applyPortfolioBatch(batchPayload) {
  const body = Array.isArray(batchPayload?.operations)
    ? batchPayload
    : batchPayload?.op
      ? { summary: batchPayload.summary || `${batchPayload.op} on ${batchPayload.section}`, operations: [batchPayload] }
      : null;
  if (!body) {
    throw new Error('JSON must contain an "operations" array or a single "{ op, section, ... }" object.');
  }
  return request('/api/portfolio/batch', {
    method: 'POST',
    body,
  });
}

export async function fetchPortfolioVersions() {
  return request('/api/portfolio/versions');
}

export async function rollbackPortfolioVersion(version = undefined) {
  return request('/api/portfolio/rollback', {
    method: 'POST',
    body: version !== undefined ? { version } : {},
  });
}

export async function uploadAsset(file, folder = 'images') {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  const data = await request('/api/assets/upload', {
    method: 'POST',
    body: form,
    isForm: true,
  });
  return data.url;
}

export async function loginAdmin(email, password) {
  const data = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password },
  });
  if (data?.token) {
    setStoredAdminToken(data.token);
  }
  return data;
}

export async function checkAdminSession() {
  try {
    const data = await request('/api/auth/me');
    if (!data?.authenticated) {
      setStoredAdminToken(null);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function logoutAdmin() {
  setStoredAdminToken(null);
  try {
    await request('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore network error on sign out
  }
}
