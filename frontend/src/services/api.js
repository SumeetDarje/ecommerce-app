import axios from 'axios';
import { getAccessToken, setAccessToken, clearAccessToken } from '../utils/tokenStore.js';

const baseConfig = {
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true, // send the HttpOnly refresh cookie
  timeout: 60_000, // free hosting can take ~50s to wake up
};

// The app's main client (has interceptors)
const api = axios.create(baseConfig);

// A bare client used only for /auth/refresh, so the refresh call can never
// trigger the interceptor below (which would cause an infinite loop).
const bareClient = axios.create(baseConfig);

// ---------- Attach the access token to every request ----------
api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ---------- Silent refresh ("single flight") ----------
// If five requests fail at once with an expired token, we must call
// /auth/refresh ONCE, not five times. Our server rotates refresh tokens, so
// parallel refreshes would invalidate each other and log the user out.
let refreshPromise = null;

export const refreshSession = () => {
  if (!refreshPromise) {
    refreshPromise = bareClient
      .post('/auth/refresh')
      .then((res) => {
        const { accessToken, user } = res.data.data;
        setAccessToken(accessToken);
        return user;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
};

// AuthProvider registers a function here to run when the session is truly dead.
let onAuthFailure = () => {};
export const setAuthFailureHandler = (handler) => {
  onAuthFailure = handler || (() => {});
};

// ---------- Handle 401s ----------
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const code = error.response?.data?.code;

    if (!original || status !== 401) return Promise.reject(error);

    // Token expired (or missing after a page reload): refresh once, then retry.
    if ((code === 'TOKEN_EXPIRED' || code === 'NO_TOKEN') && !original._retry) {
      original._retry = true; // never retry the same request twice
      try {
        await refreshSession();
        return api(original); // the request interceptor adds the NEW token
      } catch {
        clearAccessToken();
        onAuthFailure();
        return Promise.reject(error);
      }
    }

    // The account was deactivated, or the token is garbage: end the session.
    if (code === 'ACCOUNT_INACTIVE' || code === 'TOKEN_INVALID') {
      clearAccessToken();
      onAuthFailure();
    }

    // Anything else (e.g. wrong password at login) goes back to the caller.
    return Promise.reject(error);
  }
);

export default api;