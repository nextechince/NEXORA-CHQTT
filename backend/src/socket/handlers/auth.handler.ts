import { Server as SocketIOServer, Socket } from 'socket.io';
import { redisClient } from '../../config/redis';

export const handleAuthEvents = (io: SocketIOServer, socket: Socket) => {
  // Update user status
  socket.on('user:status', async (data: { status: string }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      await redisClient.set(`user:${userId}:status`, data.status);
      socket.broadcast.emit('user:status:updated', {
        userId,
        status: data.status,
      });
    } catch (error) {
      console.error('Error updating user status:', error);
    }
  });

  // Get user status
  socket.on('user:get:status', async (data: { userId: string }) => {
    try {
      const status = await redisClient.get(`user:${data.userId}:status`);
      socket.emit('user:status', {
        userId: data.userId,
        status: status || 'OFFLINE',
      });
    } catch (error) {
      console.error('Error getting user status:', error);
    }
  });

  // Update user typing
  socket.on('user:typing', async (data: { chatId: string; isTyping: boolean }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    socket.to(data.chatId).emit('user:typing', {
      userId,
      chatId: data.chatId,
      isTyping: data.isTyping,
    });
  });
};