import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { setUnauthorizedHandler, tokenStorage } from '../services/api';
import * as authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token exists we must verify it with the server before deciding who the user is.
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));

  const clearSession = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  const startSession = useCallback(({ token, user: nextUser }) => {
    tokenStorage.set(token);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearSession);
    return () => setUnauthorizedHandler(null);
  }, [clearSession]);

  useEffect(() => {
    if (!tokenStorage.get()) return undefined;
    let cancelled = false;
    authService
      .meRequest()
      .then((data) => !cancelled && setUser(data.user))
      .catch((error) => {
        // Only drop the token when the server rejected it; keep it through a temporary network failure.
        if (error.response?.status === 401) clearSession();
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [clearSession]);

  const login = useCallback(async (payload) => startSession(await authService.loginRequest(payload)), [startSession]);
  const register = useCallback(async (payload) => startSession(await authService.registerRequest(payload)), [startSession]);

  const value = useMemo(
    () => ({ user, loading, isAuthenticated: Boolean(user), login, register, logout: clearSession, startSession, setUser }),
    [user, loading, login, register, clearSession, startSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = { children: PropTypes.node.isRequired };

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
