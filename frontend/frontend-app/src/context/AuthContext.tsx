import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { type AuthResponse, type LoginPayload, type RegisterPayload } from '../services/authService';
import { useAuth } from '../hooks/useAuth';
import { persistSessionData, clearSessionData, getStoredSession } from '../utils/tokenStorage';

type AuthState = {
  user: AuthResponse['user'] | null;
  accessToken: string | null;
  refreshToken: string | null;
};

type AuthContextValue = {
  user: AuthState['user'];
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<AuthResponse>;
  register: (payload: RegisterPayload) => Promise<{ message: string } | undefined>;
  logout: () => Promise<void>;
  setSession: (response: AuthResponse) => void;
  clearSession: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const SESSION_STORAGE_KEY = 'auth_session';

const serializeSession = (state: AuthState) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
};

const parseSessionFromStorage = (): AuthState | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  const stored = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (!stored) {
    return null;
  }

  try {
    return JSON.parse(stored) as AuthState;
  } catch (error) {
    console.error('Error parsing session from storage', error);
    return null;
  }
};

const clearSessionStorage = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_STORAGE_KEY);
};

type AuthProviderProps = {
  children: ReactNode;
};

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const navigate = useNavigate();
  const [session, setSessionState] = useState<AuthState>(() => {
    const storedSession = getStoredSession();
    return {
      user: storedSession.user ?? null,
      accessToken: storedSession.accessToken ?? null,
      refreshToken: storedSession.refreshToken ?? null,
    };
  });

  const { login, register } = useAuth();

  const persistSession = useCallback(
    (authResponse: AuthResponse) => {
      const state: AuthState = {
        user: authResponse.user,
        accessToken: authResponse.accessToken,
        refreshToken: authResponse.refreshToken,
      };

      setSessionState(state);
      persistTokens(authResponse);
    },
    []
  );

  const clearSession = useCallback(() => {
    setSessionState({
      user: null,
      accessToken: null,
      refreshToken: null,
    });
    clearTokens();
  }, []);

  const handleLogin = useCallback(
    async (payload: LoginPayload) => {
      const response = await login(payload);

      if (response) {
        persistSession(response);
      }

      return response;
    },
    [login, persistSession]
  );

  const handleRegister = useCallback(
    async (payload: RegisterPayload) => {
      const response = await register(payload);

      return response;
    },
    [register]
  );

  const logout = useCallback(async () => {
    clearSession();
  }, [clearSession]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session.user,
      isAuthenticated: Boolean(session.accessToken),
      login: handleLogin,
      register: handleRegister,
      logout,
      setSession: persistSession,
      clearSession,
    }),
    [clearSession, handleLogin, handleRegister, logout, persistSession, session.accessToken, session.user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuthContext debe usarse dentro de un AuthProvider');
  }

  return context;
};