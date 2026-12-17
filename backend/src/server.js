import { config } from './config/env.js';
import app from './app.js';
import { checkConnection, closePool } from './config/db.js';

const start = async () => {
  // Fail fast: don't accept traffic if the database is unreachable
  try {
    const info = await checkConnection();
    console.log(`Database connected: ${info.database}`);
  } catch (err) {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  }

  const server = app.listen(config.port, () => {
    console.log(`Server running in ${config.env} mode on port ${config.port}`);
  });

  // Graceful shutdown: stop accepting requests, finish in-flight ones, close DB
  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down...`);
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref(); // force exit after 10s
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled promise rejection:', reason);
    shutdown('unhandledRejection');
  });
};

start();