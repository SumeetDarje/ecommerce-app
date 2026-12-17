/**
 * Wraps an async controller so a rejected promise is forwarded to the
 * global error handler. Express 5 does this natively, but keeping the
 * wrapper is harmless and makes the intent explicit.
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;