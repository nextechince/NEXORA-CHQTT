import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../../config/database';

export const handleChatEvents = (io: SocketIOServer, socket: Socket) => {
  // Join chat room
  socket.on('chat:join', async (data: { chatId: string }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const chat = await prisma.chat.findUnique({
        where: { id: data.chatId },
        include: {
          participants: {
            where: { userId },
          },
        },
      });

      if (chat && chat.participants.length > 0) {
        socket.join(data.chatId);
        socket.emit('chat:joined', { chatId: data.chatId });
        
        // Notify others
        socket.to(data.chatId).emit('user:joined:chat', {
          userId,
          chatId: data.chatId,
        });
      } else {
        socket.emit('chat:join:error', {
          error: 'Chat not found or user not a participant',
        });
      }
    } catch (error) {
      console.error('Error joining chat:', error);
      socket.emit('chat:join:error', { error: 'Failed to join chat' });
    }
  });

  // Leave chat room
  socket.on('chat:leave', (data: { chatId: string }) => {
    socket.leave(data.chatId);
    socket.emit('chat:left', { chatId: data.chatId });
    
    // Notify others
    socket.to(data.chatId).emit('user:left:chat', {
      userId: socket.data.user?.id,
      chatId: data.chatId,
    });
  });

  // Mark chat as read
  socket.on('chat:read', async (data: { chatId: string; messageId: string }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      await prisma.message.update({
        where: { id: data.messageId },
        data: { readAt: new Date() },
      });

      await prisma.chatParticipant.update({
        where: {
          chatId_userId: {
            chatId: data.chatId,
            userId,
          },
        },
        data: { lastReadAt: new Date() },
      });

      socket.to(data.chatId).emit('message:read', {
        messageId: data.messageId,
        userId,
        chatId: data.chatId,
      });
    } catch (error) {
      console.error('Error marking chat as read:', error);
    }
  });
};