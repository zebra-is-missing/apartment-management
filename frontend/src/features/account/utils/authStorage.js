const STORAGE_KEY = "bluemoon_auth_session";
export const AUTH_CHANGED_EVENT = "auth-session-changed";

export function readAuthSession() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.account?.id || !parsed?.account?.role) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function getAuthToken() {
  return readAuthSession()?.token || null;
}

export function getStoredAccount() {
  return readAuthSession()?.account || null;
}

export function saveAuthSession(session) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearAuthSession() {
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}
