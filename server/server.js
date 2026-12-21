import mongoose from 'mongoose';
import app from './app.js';
import { env, assertEnv } from './config/env.js';
import { connectDB } from './config/db.js';

const start = async () => {
  assertEnv();
  await connectDB();
  const server = app.listen(env.port, () => console.log(`API listening on port ${env.port} (${env.nodeEnv})`));

  // Hosts (Render, Railway) send SIGTERM on deploy/restart: finish in-flight requests, then close the DB.
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down gracefully`);
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref(); // don't hang forever
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
  process.exit(1);
});

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
