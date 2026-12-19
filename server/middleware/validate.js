import ApiError from '../utils/ApiError.js';

// Validates req.body with a zod schema and replaces it with the parsed (trimmed/normalised) data.
export const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    return next(new ApiError(400, errors[0]?.message || 'Invalid input', errors));
  }
  req.body = result.data;
  return next();
};

// Validates req.query. Express 5 makes req.query read-only, so the parsed result goes to res.locals.query.
export const validateQuery = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.query);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    return next(new ApiError(400, errors[0]?.message || 'Invalid query', errors));
  }
  res.locals.query = result.data;
  return next();
};
