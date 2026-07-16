import http from 'http';
import app from './app';
import { env } from './config/env';
import { prisma } from './config/database';
import { redisClient } from './config/redis';
import { configureSocket } from './config/socket';
import { initializeSocketHandlers } from './socket';

const server = http.createServer(app);
const io = configureSocket(server);

// Initialize socket handlers
initializeSocketHandlers(io);

const PORT = env.port;

async function startServer() {
  try {
    // Test database connection
    await prisma.$connect();
    console.log('✅ Database connected successfully');

    // Test Redis connection
    await redisClient.ping();
    console.log('✅ Redis connected successfully');

    // Start server
    server.listen(PORT, () => {
      console.log(`🚀 ${env.appName} server running on port ${PORT}`);
      console.log(`📡 Environment: ${env.nodeEnv}`);
      console.log(`🌐 API URL: ${env.appUrl}`);
      console.log(`🔌 WebSocket: ${env.appUrl}/socket.io`);
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
  
  await prisma.$disconnect();
  await redisClient.quit();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
  
  await prisma.$disconnect();
  await redisClient.quit();
  process.exit(0);
});

startServer();