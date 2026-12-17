import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyAccessToken } from '../utils/tokens.js';
import * as userModel from '../models/user.model.js';

/**
 * Requires a valid access token. Sets req.user from the DATABASE (not from
 * the token), so a deactivated user or a demoted admin loses access
 * immediately, even while their 15-minute token is still valid.
 */
export const authenticate = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw ApiError.unauthorized('Authentication required', 'NO_TOKEN');
  }

  let payload;
  try {
    payload = verifyAccessToken(header.slice(7).trim());
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Access token expired', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Invalid access token', 'TOKEN_INVALID');
  }

  const userId = Number(payload.sub);
  if (!Number.isInteger(userId)) {
    throw ApiError.unauthorized('Invalid access token', 'TOKEN_INVALID');
  }

  const user = await userModel.findById(userId);
  if (!user || !user.is_active) {
    throw ApiError.unauthorized('Account not found or deactivated', 'ACCOUNT_INACTIVE');
  }

  req.user = user;
  next();
});

// Role check. Always place AFTER authenticate.
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };

export const requireAdmin = authorize('admin');