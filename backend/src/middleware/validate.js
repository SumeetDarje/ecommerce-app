/**
 * validate(schema) parses req.body with a Zod schema.
 * On success, req.body is REPLACED with the cleaned data (trimmed,
 * lower-cased email, unknown fields such as "role" removed).
 * On failure, the ZodError goes to errorHandler -> 400 with field errors.
 */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) return next(result.error);
  req.body = result.data;
  next();
};