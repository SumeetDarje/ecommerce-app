import { ZodError } from 'zod';
import { config } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

// PostgreSQL error codes -> safe, generic HTTP responses.
// We never send raw database messages to clients (they leak table names).
const PG_ERRORS = {
  '23505': [409, 'A record with this value already exists'], // unique_violation
  '23503': [409, 'This action conflicts with related records'], // foreign_key_violation
  '23502': [400, 'A required value is missing'], // not_null_violation
  '23514': [400, 'A value is outside the allowed range'], // check_violation
  '22P02': [400, 'Invalid value format'], // invalid_text_representation
  '22001': [400, 'A value is too long'], // string_data_right_truncation
  '40001': [409, 'Conflicting update, please retry'], // serialization_failure
  '40P01': [409, 'Conflicting update, please retry'], // deadlock_detected
  '57P01': [503, 'Service temporarily unavailable'], // admin_shutdown
  '57P03': [503, 'Service temporarily unavailable'], // cannot_connect_now
};

const normalizeError = (err) => {
  if (err instanceof ApiError) return err;

  if (err instanceof ZodError) {
    const errors = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return new ApiError(400, 'Validation failed', errors);
  }

    if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'Each image must be 5 MB or smaller',
      LIMIT_FILE_COUNT: 'You can upload at most 8 images at once',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field. Use the field name "images"',
    };
    return new ApiError(400, messages[err.code] || 'Invalid file upload');
  }

  if (err.type === 'entity.parse.failed') {
    return new ApiError(400, 'Invalid JSON in request body');
  }
  if (err.type === 'entity.too.large') {
    return new ApiError(413, 'Request body is too large');
  }

  if (err.code && PG_ERRORS[err.code]) {
    const [status, message] = PG_ERRORS[err.code];
    const apiError = new ApiError(status, message);
    apiError.constraint = err.constraint; // for logs and dev only
    return apiError;
  }

  if (['ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET'].includes(err.code)) {
    return new ApiError(503, 'Service temporarily unavailable');
  }

  // Errors from Express/body-parser that are safe to show (http-errors)
  if (err.expose && err.statusCode >= 400 && err.statusCode < 500) {
    return new ApiError(err.statusCode, err.message);
  }

  return null; // unknown -> treated as a 500
};

// Express recognises error handlers by their FOUR parameters.
export const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const apiError = normalizeError(err) ?? new ApiError(500, 'Internal server error');
  const { statusCode } = apiError;

  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl}`, err);
  }

  const body = { success: false, message: apiError.message };
  if (apiError.errors) body.code = apiError.code;
  if (!config.isProd && statusCode >= 500) {
    body.stack = err.stack;
    if (apiError.constraint) body.constraint = apiError.constraint;
  }

  return res.status(statusCode).json(body);
};