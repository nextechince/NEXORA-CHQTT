import { Server as SocketIOServer, Socket } from 'socket.io';
import { authenticateSocket } from './middlewares/auth.middleware';
import { handleAuthEvents } from './handlers/auth.handler';
import { handleChatEvents } from './handlers/chat.handler';
import { handleMessageEvents } from './handlers/message.handler';
import { handleCallEvents } from './handlers/call.handler';
import { handleNotificationEvents } from './handlers/notification.handler';

export const initializeSocketHandlers = (io: SocketIOServer) => {
  // Middleware for authentication
  io.use(authenticateSocket);

  io.on('connection', (socket: Socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);
    
    // Store socket connection in Redis
    const userId = socket.data.user?.id;
    if (userId) {
      io.emit('user:online', { userId, socketId: socket.id });
    }

    // Initialize handlers
    handleAuthEvents(io, socket);
    handleChatEvents(io, socket);
    handleMessageEvents(io, socket);
    handleCallEvents(io, socket);
    handleNotificationEvents(io, socket);

    // Disconnect handler
    socket.on('disconnect', () => {
      console.log(`🔌 Client disconnected: ${socket.id}`);
      if (userId) {
        io.emit('user:offline', { userId, socketId: socket.id });
      }
    });

    // Error handler
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error);
    });
  });

  return io;
};