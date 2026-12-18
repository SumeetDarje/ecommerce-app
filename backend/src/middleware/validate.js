/**
 * validate(schema): parses req.body and REPLACES it with the cleaned data
 * (trimmed, unknown fields such as "role" removed).
 */
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {});
  if (!result.success) return next(result.error);
  req.body = result.data;
  next();
};

/**
 * validateQuery(schema): parses req.query. In Express 5, req.query is a
 * read-only getter and cannot be reassigned, so the cleaned values are
 * placed on req.validatedQuery instead.
 */
export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query ?? {});
  if (!result.success) return next(result.error);
  req.validatedQuery = result.data;
  next();
};