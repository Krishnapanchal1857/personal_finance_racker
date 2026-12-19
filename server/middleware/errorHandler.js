import { isProduction } from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
};

// Translate library errors into clean API errors.
const normalise = (err) => {
  if (err instanceof ApiError) return err;
  if (err.code === 11000) return new ApiError(409, 'An account with this email already exists.');
  if (err.name === 'ValidationError') return new ApiError(400, Object.values(err.errors)[0]?.message || 'Invalid input');
  if (err.name === 'CastError') return new ApiError(400, 'Invalid identifier.');
  if (err.type === 'entity.parse.failed') return new ApiError(400, 'Malformed JSON body.');
  if (err.type === 'entity.too.large') return new ApiError(413, 'Request body is too large.');
  return err;
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (rawErr, req, res, next) => {
  const err = normalise(rawErr);
  const status = err.statusCode || 500;
  if (status >= 500) console.error(rawErr);
  res.status(status).json({
    success: false,
    // Never leak internals for unexpected errors in production.
    message: status >= 500 && isProduction ? 'Something went wrong on our side.' : err.message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
};
