import express from 'express';
import compression from 'compression';
import morgan from 'morgan';
import { env } from './config/env';
import { corsMiddleware } from './middleware/cors.middleware';
import { helmetMiddleware } from './middleware/helmet.middleware';
import { errorHandler } from './middleware/error.middleware';
import { generalRateLimiter } from './middleware/rate-limit.middleware';

// Import routes
import authRoutes from './routes/v1/auth.routes';
import userRoutes from './routes/v1/user.routes';
import chatRoutes from './routes/v1/chat.routes';
import messageRoutes from './routes/v1/message.routes';
import groupRoutes from './routes/v1/group.routes';
import channelRoutes from './routes/v1/channel.routes';
import callRoutes from './routes/v1/call.routes';
import mediaRoutes from './routes/v1/media.routes';
import notificationRoutes from './routes/v1/notification.routes';
import adminRoutes from './routes/v1/admin.routes';

const app = express();

// Middleware
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(morgan(env.nodeEnv === 'development' ? 'dev' : 'combined'));

// Apply rate limiting to all routes
app.use(generalRateLimiter);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: env.nodeEnv,
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/chats', chatRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/groups', groupRoutes);
app.use('/api/v1/channels', channelRoutes);
app.use('/api/v1/calls', callRoutes);
app.use('/api/v1/media', mediaRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
  });
});

// Error handler
app.use(errorHandler);

export default app;