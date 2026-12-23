const { config, validateRequiredEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { ensureIndexes } = require('./scripts/seed');
const { createApp } = require('./app');

async function startServer() {
  validateRequiredEnv(['mongodbUri', 'jwtSecret']);
  await connectDB();
  await ensureIndexes();

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(
      `Meeting Room Booking API running on http://localhost:${config.port} (${config.nodeEnv})`
    );
  });

  const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});
