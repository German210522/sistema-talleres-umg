import type { AuthResponse, AuthUser } from '../services/authService';

const ACCESS_TOKEN_COOKIE = 'umg_access_token';
const REFRESH_TOKEN_COOKIE = 'umg_refresh_token';
const AUTH_USER_STORAGE_KEY = 'umg_auth_user';

const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

const decodePayload = (token: string) => {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;

    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(normalized);
    return JSON.parse(json) as { exp?: number };
  } catch (error) {
    console.error('Unable to decode token payload', error);
    return null;
  }
};

const buildCookieString = (name: string, value: string, expires?: Date) => {
  if (!isBrowser) return '';

  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  const expiresSegment = expires ? `; Expires=${expires.toUTCString()}` : '';

  return `${name}=${value}; Path=/; SameSite=Strict${secure}${expiresSegment}`;
};

const setCookie = (name: string, value: string, expires?: Date) => {
  if (!isBrowser) return;
  document.cookie = buildCookieString(name, value, expires);
};

const clearCookie = (name: string) => {
  if (!isBrowser) return;
  document.cookie = `${name}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
};

const getCookie = (name: string) => {
  if (!isBrowser) return null;

  const cookies = document.cookie.split('; ').map((cookie) => cookie.split('='));
  const match = cookies.find(([cookieName]) => cookieName === name);
  return match?.[1] ?? null;
};

const resolveExpiry = (token: string) => {
  const payload = decodePayload(token);
  if (!payload?.exp) {
    return undefined;
  }

  return new Date(payload.exp * 1000);
};

const storeUser = (user: AuthUser) => {
  if (!isBrowser) return;
  window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
};

const getStoredUserInternal = (): AuthUser | null => {
  if (!isBrowser) {
    return null;
  }

  const stored = window.localStorage.getItem(AUTH_USER_STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored) as AuthUser;
  } catch (error) {
    console.error('Unable to parse stored user', error);
    return null;
  }
};

const clearStoredUser = () => {
  if (!isBrowser) return;
  window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
};

export const persistTokens = (response: Pick<AuthResponse, 'accessToken' | 'refreshToken'>) => {
  const accessExpiry = resolveExpiry(response.accessToken);
  const refreshExpiry = resolveExpiry(response.refreshToken);

  setCookie(ACCESS_TOKEN_COOKIE, response.accessToken, accessExpiry);
  setCookie(REFRESH_TOKEN_COOKIE, response.refreshToken, refreshExpiry);
};

export const persistSessionData = (response: AuthResponse) => {
  persistTokens(response);
  storeUser(response.user);
};

export const clearTokens = () => {
  clearCookie(ACCESS_TOKEN_COOKIE);
  clearCookie(REFRESH_TOKEN_COOKIE);
};

export const clearSessionData = () => {
  clearTokens();
  clearStoredUser();
};

export const getAccessToken = () => getCookie(ACCESS_TOKEN_COOKIE);

export const getRefreshToken = () => getCookie(REFRESH_TOKEN_COOKIE);

export const getStoredTokens = () => ({
  accessToken: getAccessToken(),
  refreshToken: getRefreshToken(),
});

export const getStoredUser = () => getStoredUserInternal();

export const getStoredSession = () => ({
  ...getStoredTokens(),
  user: getStoredUserInternal(),
});