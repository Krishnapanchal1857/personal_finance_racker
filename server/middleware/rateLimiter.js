import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

const common = {
  windowMs: 15 * 60 * 1000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => !env.rateLimitEnabled,
};

// Brute-force protection on credential endpoints.
export const authLimiter = rateLimit({
  ...common,
  limit: env.authRateLimit,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

// Broad safety net for the whole API (scraping, runaway clients).
export const apiLimiter = rateLimit({
  ...common,
  limit: env.apiRateLimit,
  message: { success: false, message: 'Too many requests. Please slow down and try again shortly.' },
});
