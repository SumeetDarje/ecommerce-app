import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/auth.service.js';

const REFRESH_COOKIE = 'refresh_token';

// path '/api/auth': the browser sends this cookie ONLY to auth endpoints.
const cookieOptions = () => ({
  httpOnly: true, // JavaScript cannot read it (XSS protection)
  secure: config.cookie.secure, // HTTPS only in production
  sameSite: config.cookie.sameSite, // CSRF protection
  path: '/api/auth',
});

const requestMeta = (req) => ({
  userAgent: req.get('user-agent')?.slice(0, 255) ?? null,
  ip: req.ip ?? null,
});

const sendSession = (res, session, message, statusCode = 200) => {
  res.cookie(REFRESH_COOKIE, session.refreshToken, {
    ...cookieOptions(),
    expires: session.refreshExpiresAt,
  });
  res.set('Cache-Control', 'no-store'); // never cache tokens
  return sendSuccess(
    res,
    { user: session.user, accessToken: session.accessToken },
    message,
    statusCode
  );
};

export const register = asyncHandler(async (req, res) => {
  const session = await authService.register(req.body, requestMeta(req));
  sendSession(res, session, 'Registration successful', 201);
});

export const login = asyncHandler(async (req, res) => {
  const session = await authService.login(req.body, requestMeta(req));
  sendSession(res, session, 'Login successful');
});

export const refresh = asyncHandler(async (req, res) => {
  try {
    const session = await authService.refreshSession(
      req.cookies?.[REFRESH_COOKIE],
      requestMeta(req)
    );
    sendSession(res, session, 'Token refreshed');
  } catch (err) {
    if (err instanceof ApiError && err.statusCode === 401) {
      res.clearCookie(REFRESH_COOKIE, cookieOptions());
    }
    throw err;
  }
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.cookies?.[REFRESH_COOKIE]);
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
  sendSuccess(res, null, 'Logged out successfully');
});

export const me = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user }, 'Current user');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  await authService.forgotPassword(req.body.email);
  sendSuccess(
    res,
    null,
    'If an account exists for this email, a password reset link has been sent.'
  );
});

export const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPassword(req.body.token, req.body.password);
  sendSuccess(res, null, 'Password reset successful. Please log in.');
});