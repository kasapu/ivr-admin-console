import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '../types';
import { getToken, getSavedUser, clearSession } from './localAuth';

// ─── Auth mode: "local" (default) or "keycloak" ───────────────────────────────
// Set VITE_AUTH_MODE=keycloak in .env if you want Keycloak OIDC
const AUTH_MODE: 'local' | 'keycloak' =
  (import.meta.env.VITE_AUTH_MODE as 'local' | 'keycloak') || 'local';

let keycloakInstance: any = null;

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authMode: 'local' | 'keycloak';
  logout: () => void;
  /** Called by LoginPage after a successful local login */
  setLocalSession: (token: string, user: User) => void;
  hasRole: (role: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null, token: null, isAuthenticated: false, isLoading: true,
  authMode: 'local', logout: () => {}, setLocalSession: () => {},
  hasRole: () => false, hasAnyRole: () => false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // ── LOCAL AUTH initialiser ─────────────────────────────────────────────────
  const initLocal = useCallback(() => {
    const savedToken = getToken();
    const savedUser = getSavedUser();
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(savedUser);
    }
    setIsLoading(false);
  }, []);

  // ── KEYCLOAK AUTH initialiser ──────────────────────────────────────────────
  const initKeycloak = useCallback(async () => {
    try {
      const mod = await import('./keycloak');
      keycloakInstance = mod.default;
      const authenticated = await keycloakInstance.init({
        onLoad: 'login-required',
        checkLoginIframe: false,
        silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
      });
      if (authenticated) {
        const p = keycloakInstance.tokenParsed;
        const roles: string[] = [
          ...(p?.realm_access?.roles || []),
          ...(p?.resource_access?.['ivr-frontend']?.roles || []),
          ...(p?.resource_access?.['ivr-backend']?.roles || []),
        ].filter((r: string) => r.startsWith('ivr-'));
        setUser({ id: p?.sub || '', email: p?.email || p?.preferred_username || '', name: p?.name || p?.preferred_username || '', username: p?.preferred_username || '', roles });
        setToken(keycloakInstance.token || null);
      }
    } catch (err) {
      console.error('Keycloak init failed:', err);
    } finally {
      setIsLoading(false);
    }

    const refreshInterval = setInterval(() => {
      keycloakInstance?.updateToken(60)
        .then((refreshed: boolean) => { if (refreshed) setToken(keycloakInstance.token || null); })
        .catch(() => keycloakInstance?.login());
    }, 30000);
    return () => clearInterval(refreshInterval);
  }, []);

  useEffect(() => {
    if (AUTH_MODE === 'keycloak') {
      initKeycloak();
    } else {
      initLocal();
    }
  }, []);

  const logout = useCallback(() => {
    if (AUTH_MODE === 'keycloak' && keycloakInstance) {
      keycloakInstance.logout({ redirectUri: window.location.origin });
    } else {
      clearSession();
      setUser(null);
      setToken(null);
    }
  }, []);

  /** Called by the local LoginPage after successful /auth/login */
  const setLocalSession = useCallback((newToken: string, newUser: User) => {
    setToken(newToken);
    setUser(newUser);
  }, []);

  const hasRole = useCallback((role: string) => user?.roles?.includes(role) ?? false, [user]);
  const hasAnyRole = useCallback((roles: string[]) => roles.some((r) => user?.roles?.includes(r)) ?? false, [user]);

  return (
    <AuthContext.Provider value={{
      user, token, isAuthenticated: !!user, isLoading,
      authMode: AUTH_MODE,
      logout, setLocalSession, hasRole, hasAnyRole,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
