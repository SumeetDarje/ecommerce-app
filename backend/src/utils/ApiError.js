/**
 * An error we throw on purpose, carrying the HTTP status code to return.
 * Example: throw ApiError.notFound('Product not found');
 */
export default class ApiError extends Error {
  constructor(statusCode, message, errors = null, code = null) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.errors = errors; // optional field-level details, e.g. validation
    this.code = code; // optional machine-readable code, e.g. TOKEN_EXPIRED
    Error.captureStackTrace?.(this, this.constructor);
  }

  static badRequest(message = 'Bad request', errors = null) {
    return new ApiError(400, message, errors);
  }
  static unauthorized(message = 'Authentication required', code = null) {
    return new ApiError(401, message, null, code);
  }
  static forbidden(message = 'You do not have permission to do this') {
    return new ApiError(403, message);
  }
  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }
  static conflict(message = 'Conflict') {
    return new ApiError(409, message);
  }
}