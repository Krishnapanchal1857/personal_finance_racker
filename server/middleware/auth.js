import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { verifyToken } from '../utils/token.js';

// Attaches req.user. Every private query must then be scoped by req.user._id.
export const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Please sign in to continue.');

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }

  // The subject must be a plain 24-char hex id. Anything else (e.g. an operator object like {"$ne": null}) is rejected
  // before it can reach a query.
  if (typeof payload.sub !== 'string' || !/^[0-9a-f]{24}$/i.test(payload.sub)) {
    throw new ApiError(401, 'Your session is no longer valid. Please sign in again.');
  }

  const user = await User.findById(payload.sub).select('+passwordChangedAt');
  if (!user) throw new ApiError(401, 'Your session is no longer valid. Please sign in again.');
  if (user.passwordChangedAt && Math.floor(user.passwordChangedAt.getTime() / 1000) > payload.iat) {
    throw new ApiError(401, 'Your password was changed. Please sign in again.');
  }

  req.user = user;
  next();
});
