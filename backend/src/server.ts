import http from 'http';
import { createApp } from './app.js';
import { config } from './config/index.js';
import { socketManager } from './sockets/socket.manager.js';
import { expiryWorker } from './workers/expiry.worker.js';
import { disconnectPrisma } from './utils/prisma.js';

const app = createApp();
const server = http.createServer(app);

// Initialize Socket.IO
socketManager.initialize(server, config.clientUrl);

// Start HTTP server
server.listen(config.port, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Ticket Booking API Server running on port ${config.port}`);
  console.log(`📡 Environment: ${config.nodeEnv}`);
  console.log(`🌐 API Base URL: http://localhost:${config.port}/api`);
  console.log(`🔄 Client URL: ${config.clientUrl}`);
  console.log(`======================================================\n`);

  // Start background hold & offer sweeper
  expiryWorker.start();
});

// Graceful shutdown
async function gracefulShutdown(signal: string) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  expiryWorker.stop();
  server.close(async () => {
    console.log('[Server] HTTP server closed');
    await disconnectPrisma();
    console.log('[Server] Database connection closed');
    process.exit(0);
  });
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
