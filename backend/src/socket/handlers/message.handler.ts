import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../../config/database';

export const handleMessageEvents = (io: SocketIOServer, socket: Socket) => {
  // Send message
  socket.on('message:send', async (data: {
    chatId: string;
    content: string;
    type?: string;
    replyToId?: string;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const message = await prisma.message.create({
        data: {
          chatId: data.chatId,
          senderId: userId,
          content: data.content,
          type: (data.type as any) || 'TEXT',
          replyToId: data.replyToId,
          sentAt: new Date(),
        },
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
            },
          },
          reactions: true,
        },
      });

      // Update chat's last message
      await prisma.chat.update({
        where: { id: data.chatId },
        data: {
          lastMessageId: message.id,
          lastMessageAt: new Date(),
        },
      });

      // Emit to all participants
      io.to(data.chatId).emit('message:received', message);
      
      // Emit delivery status to sender
      socket.emit('message:delivered', {
        messageId: message.id,
        chatId: data.chatId,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('message:send:error', {
        error: 'Failed to send message',
      });
    }
  });

  // Delete message
  socket.on('message:delete', async (data: {
    messageId: string;
    chatId: string;
    forEveryone: boolean;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const message = await prisma.message.findUnique({
        where: { id: data.messageId },
        include: {
          chat: true,
        },
      });

      if (!message) {
        return socket.emit('message:delete:error', {
          error: 'Message not found',
        });
      }

      if (data.forEveryone) {
        // Check if user is the sender or has admin permissions
        if (message.senderId !== userId) {
          // Check if user is admin of the chat
          const participant = await prisma.chatParticipant.findUnique({
            where: {
              chatId_userId: {
                chatId: data.chatId,
                userId,
              },
            },
          });

          if (!participant || (participant.role !== 'ADMIN' && participant.role !== 'OWNER')) {
            return socket.emit('message:delete:error', {
              error: 'Not authorized to delete this message for everyone',
            });
          }
        }

        await prisma.message.update({
          where: { id: data.messageId },
          data: { isDeleted: true },
        });

        io.to(data.chatId).emit('message:deleted', {
          messageId: data.messageId,
          chatId: data.chatId,
          deletedBy: userId,
          forEveryone: true,
        });
      } else {
        // Delete only for the current user (hide message)
        // Implement user-specific message deletion in a separate table or flag
        socket.emit('message:deleted', {
          messageId: data.messageId,
          chatId: data.chatId,
          deletedBy: userId,
          forEveryone: false,
        });
      }
    } catch (error) {
      console.error('Error deleting message:', error);
      socket.emit('message:delete:error', {
        error: 'Failed to delete message',
      });
    }
  });

  // Edit message
  socket.on('message:edit', async (data: {
    messageId: string;
    chatId: string;
    content: string;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const message = await prisma.message.findUnique({
        where: { id: data.messageId },
      });

      if (!message || message.senderId !== userId) {
        return socket.emit('message:edit:error', {
          error: 'Not authorized to edit this message',
        });
      }

      const updated = await prisma.message.update({
        where: { id: data.messageId },
        data: {
          content: data.content,
          isEdited: true,
        },
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
            },
          },
        },
      });

      io.to(data.chatId).emit('message:edited', updated);
    } catch (error) {
      console.error('Error editing message:', error);
      socket.emit('message:edit:error', {
        error: 'Failed to edit message',
      });
    }
  });

  // React to message
  socket.on('message:react', async (data: {
    messageId: string;
    chatId: string;
    emoji: string;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const existingReaction = await prisma.messageReaction.findUnique({
        where: {
          messageId_userId_emoji: {
            messageId: data.messageId,
            userId,
            emoji: data.emoji,
          },
        },
      });

      let reaction;
      if (existingReaction) {
        // Remove reaction if it exists
        await prisma.messageReaction.delete({
          where: {
            id: existingReaction.id,
          },
        });
        reaction = { removed: true };
      } else {
        // Add new reaction
        reaction = await prisma.messageReaction.create({
          data: {
            messageId: data.messageId,
            userId,
            emoji: data.emoji,
          },
        });
      }

      io.to(data.chatId).emit('message:reacted', {
        messageId: data.messageId,
        userId,
        emoji: data.emoji,
        chatId: data.chatId,
        ...reaction,
      });
    } catch (error) {
      console.error('Error reacting to message:', error);
      socket.emit('message:react:error', {
        error: 'Failed to react to message',
      });
    }
  });

  // Pin message
  socket.on('message:pin', async (data: {
    messageId: string;
    chatId: string;
    pin: boolean;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      // Check if user has permission to pin
      const participant = await prisma.chatParticipant.findUnique({
        where: {
          chatId_userId: {
            chatId: data.chatId,
            userId,
          },
        },
      });

      if (!participant || (participant.role !== 'ADMIN' && participant.role !== 'OWNER')) {
        return socket.emit('message:pin:error', {
          error: 'Not authorized to pin messages',
        });
      }

      await prisma.message.update({
        where: { id: data.messageId },
        data: {
          metadata: {
            isPinned: data.pin,
          },
        },
      });

      io.to(data.chatId).emit('message:pinned', {
        messageId: data.messageId,
        chatId: data.chatId,
        pinned: data.pin,
        pinnedBy: userId,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error pinning message:', error);
      socket.emit('message:pin:error', {
        error: 'Failed to pin message',
      });
    }
  });
};