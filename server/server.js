import app from './app.js';
import { env, assertEnv } from './config/env.js';
import { connectDB } from './config/db.js';

const start = async () => {
  assertEnv();
  await connectDB();
  app.listen(env.port, () => console.log(`API listening on port ${env.port} (${env.nodeEnv})`));
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
