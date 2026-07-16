import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../../config/database';

export const handleNotificationEvents = (io: SocketIOServer, socket: Socket) => {
  // Mark notification as read
  socket.on('notification:read', async (data: {
    notificationId: string;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      await prisma.notification.update({
        where: {
          id: data.notificationId,
          userId,
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

      socket.emit('notification:read:confirmed', {
        notificationId: data.notificationId,
      });
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  });

  // Mark all notifications as read
  socket.on('notification:read:all', async () => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      await prisma.notification.updateMany({
        where: {
          userId,
          isRead: false,
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

      socket.emit('notification:read:all:confirmed');
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  });

  // Get unread count
  socket.on('notification:count', async () => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const count = await prisma.notification.count({
        where: {
          userId,
          isRead: false,
        },
      });

      socket.emit('notification:count', {
        count,
      });
    } catch (error) {
      console.error('Error getting notification count:', error);
    }
  });
};