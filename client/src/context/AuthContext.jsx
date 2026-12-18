import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { extractApiError, registerUnauthorizedHandler } from '../services/api';
import {
  fetchCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from '../services/authService';

export const AuthContext = createContext(null);

/**
 * Manages global authentication state and rehydrates user sessions on page reload
 * by asking GET /api/auth/session to validate the browser's httpOnly JWT cookie.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  const loadSession = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
    } catch (error) {
      const { status, message } = error.normalized || extractApiError(error);
      setUser(null);
      // 401 simply means no active session cookie; only surface unexpected/network failures
      if (status !== 401) {
        setAuthError(message);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setUser(null);
    });
  }, []);

  const login = useCallback(async (credentials) => {
    setAuthError(null);
    const loggedInUser = await loginUser(credentials);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    setAuthError(null);
    const registeredUser = await registerUser(payload);
    setUser(registeredUser);
    return registeredUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } catch {
      // Proceed with local sign-out even if the server cannot be reached
    } finally {
      setUser(null);
      setAuthError(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authLoading,
      authError,
      login,
      register,
      logout,
      refreshSession: loadSession,
    }),
    [user, authLoading, authError, login, register, logout, loadSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
