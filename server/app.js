import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, isProduction, isTest } from './config/env.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { apiLimiter } from './middleware/rateLimiter.js';

const app = express();

// Render/Railway sit behind a proxy; needed so rate limiting sees real client IPs.
if (isProduction) app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // No Origin header = same-origin or non-browser client (curl, health checks): allow.
      // Unknown browser origins simply get no CORS headers, so the browser blocks the response.
      callback(null, !origin || env.clientOrigins.includes(origin));
    },
    credentials: true,
  }),
);
app.use(express.json({ limit: '10kb' }));
if (!isTest) app.use(morgan(isProduction ? 'combined' : 'dev'));

// Financial data is private: never let browsers or intermediary proxies cache API responses.
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', apiLimiter, routes);
app.use(notFound);
app.use(errorHandler);

export default app;
