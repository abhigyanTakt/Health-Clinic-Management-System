export const ML_API_BASE = import.meta.env.VITE_ML_API_URL || 'http://localhost:8000';
export const AUTH_STORAGE_KEY = 'pulsecare_auth_session_v1';
export const AUTH_TOKEN_KEY = 'pulsecare_jwt_token_v1';

export function getAuthToken() {
  try {
    return (
      localStorage.getItem(AUTH_TOKEN_KEY) ||
      sessionStorage.getItem(AUTH_TOKEN_KEY) ||
      null
    );
  } catch {
    return null;
  }
}

export function getAuthHeaders(extraHeaders = {}) {
  const token = getAuthToken();
  return token
    ? { ...extraHeaders, Authorization: `Bearer ${token}` }
    : { ...extraHeaders };
}

export function loadAuthSession() {
  try {
    const raw =
      localStorage.getItem(AUTH_STORAGE_KEY) ||
      sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(user, accessToken = null, persist = true) {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_KEY);

    const target = persist ? localStorage : sessionStorage;
    target.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    if (accessToken) {
      target.setItem(AUTH_TOKEN_KEY, accessToken);
    }
  } catch (err) {
    console.warn('Failed to persist auth session:', err);
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_TOKEN_KEY);
  } catch (err) {
    console.warn('Failed to clear auth session:', err);
  }
}
