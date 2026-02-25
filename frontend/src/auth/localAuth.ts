/**
 * Local auth helpers – used when VITE_AUTH_MODE=local (default).
 * Stores the JWT + user profile in localStorage.
 */
import apiClient from '../api/client';
import type { User } from '../types';

const TOKEN_KEY = 'ivr_token';
const USER_KEY = 'ivr_user';

export function saveSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getSavedUser(): User | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function localLogin(username: string, password: string): Promise<{ token: string; user: User }> {
  const res = await apiClient.post<{ access_token: string; user: { username: string; email: string; name: string; roles: string[] } }>(
    '/auth/login',
    { username, password },
  );

  const token = res.data.access_token;
  const raw = res.data.user;

  const user: User = {
    id: raw.username,
    email: raw.email,
    name: raw.name,
    username: raw.username,
    roles: raw.roles,
  };

  saveSession(token, user);
  return { token, user };
}
