import type { AuthPayload } from '@arenagd/shared';

const ACCESS_TOKEN_KEY = 'arenagd_access_token';
const REFRESH_TOKEN_KEY = 'arenagd_refresh_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getRefreshTokenValue(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setToken(accessToken: string, refreshToken?: string): void {
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function removeToken(): void {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

export function isAuthenticated(): boolean {
  const token = getToken();
  if (!token) return false;

  try {
    const payload = decodeToken(token);
    if (!payload) return false;

    if (payload.exp) {
      const expiresAt = payload.exp * 1000;
      if (Date.now() >= expiresAt) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

export function decodeToken(token: string): AuthPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded) as AuthPayload;
  } catch {
    return null;
  }
}
