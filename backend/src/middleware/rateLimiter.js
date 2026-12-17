import rateLimit from 'express-rate-limit';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

const buildLimiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7', // sends RateLimit headers
    legacyHeaders: false,
    handler: (req, res, next) => next(new ApiError(429, message)),
  });

// General limiter for the whole API
export const apiLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: config.isProd ? 300 : 2000,
  message: 'Too many requests. Please try again later.',
});

// Strict limiter for login / register / forgot-password (used in Stage 5)
export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  limit: config.isProd ? 10 : 100,
  message: 'Too many attempts. Please try again in 15 minutes.',
});