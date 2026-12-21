import 'dotenv/config';

// "https://app.example.com/" (trailing slash) never equals a browser's Origin header, which would silently block every request.
export const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

export const parseOrigins = (value) =>
  (value || 'http://localhost:5173')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  clientOrigins: parseOrigins(process.env.CLIENT_URL),
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  // Rate limits (per IP, per 15 minutes). DISABLE_RATE_LIMIT exists for automated test suites only.
  rateLimitEnabled: process.env.DISABLE_RATE_LIMIT !== 'true',
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 20,
  apiRateLimit: Number(process.env.API_RATE_LIMIT) || 600,
};

export const isProduction = env.nodeEnv === 'production';
export const isTest = env.nodeEnv === 'test';

const isLocalhost = (origin) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

// Fail fast at boot instead of failing on the first request.
export const assertEnv = () => {
  const missing = ['MONGODB_URI', 'JWT_SECRET'].filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters long');

  if (isProduction) {
    // Without this the API would silently fall back to allowing only http://localhost:5173.
    if (!process.env.CLIENT_URL) throw new Error('CLIENT_URL is required in production (your deployed frontend origin)');
    for (const origin of parseOrigins(process.env.CLIENT_URL)) {
      let parsed;
      try {
        parsed = new URL(origin);
      } catch {
        throw new Error(`CLIENT_URL contains an invalid origin: "${origin}"`);
      }
      if (parsed.origin !== origin) throw new Error(`CLIENT_URL must be a bare origin without a path: "${origin}"`);
      if (parsed.protocol !== 'https:' && !isLocalhost(origin)) throw new Error(`CLIENT_URL must use https in production: "${origin}"`);
    }
  }
};
