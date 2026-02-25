import axios from 'axios';
import { getToken, clearSession } from '../auth/localAuth';

// ─── Auth mode mirrors AuthProvider ───────────────────────────────────────────
const AUTH_MODE: 'local' | 'keycloak' =
  (import.meta.env.VITE_AUTH_MODE as 'local' | 'keycloak') || 'local';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request: attach JWT ───────────────────────────────────────────────────────
apiClient.interceptors.request.use(async (config) => {
  let token: string | null = null;

  if (AUTH_MODE === 'keycloak') {
    // Lazy-import so the keycloak JS bundle is only loaded in keycloak mode
    const mod = await import('../auth/keycloak');
    token = mod.default.token ?? null;
  } else {
    token = getToken();
  }

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response: handle 401 ─────────────────────────────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      if (AUTH_MODE === 'keycloak') {
        const mod = await import('../auth/keycloak');
        mod.default.login();
      } else {
        // Clear stale local session and redirect to login
        clearSession();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
