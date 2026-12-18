import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthContext } from './AuthContext.js';
import { refreshSession, setAuthFailureHandler } from '../services/api.js';
import { loginUser, registerUser, logoutUser } from '../services/auth.service.js';
import { setAccessToken, clearAccessToken } from '../utils/tokenStore.js';

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true until we know whether a valid session exists. Prevents a logged-in
  // user from being bounced to /login while the page is still loading.
  const [initializing, setInitializing] = useState(true);
  const userRef = useRef(null);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // On first load the in-memory token is empty, so ask the server for one.
  // The browser sends the HttpOnly cookie automatically. A 401 here just
  // means "not logged in" (a red line in the console is normal).
  useEffect(() => {
    let active = true;
    refreshSession()
      .then((u) => active && setUser(u))
      .catch(() => active && setUser(null))
      .finally(() => active && setInitializing(false));
    return () => {
      active = false;
    };
  }, []);

  // Called by the Axios interceptor when the session cannot be recovered.
  useEffect(() => {
    setAuthFailureHandler(() => {
      if (userRef.current) {
        toast.error('Your session has ended. Please log in again.', { id: 'session-ended' });
      }
      setUser(null);
    });
    return () => setAuthFailureHandler(null);
  }, []);

  const login = useCallback(async (credentials) => {
    const data = await loginUser(credentials);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (details) => {
    const data = await registerUser(details);
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser(); // server revokes the refresh token + clears the cookie
    } catch {
      // Even if the network call fails, log out locally.
    } finally {
      clearAccessToken();
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
    }),
    [user, initializing, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}