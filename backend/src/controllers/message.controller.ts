import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';

export const getMessages = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { limit = 50, offset = 0, before } = req.query;

  // Check if user is participant
  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const where: any = {
    chatId,
    isDeleted: false,
  };

  if (before) {
    where.sentAt = { lt: new Date(before as string) };
  }

  const messages = await prisma.message.findMany({
    where,
    include: {
      sender: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      reactions: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      },
      media: true,
      voice: true,
      replyTo: {
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      },
    },
    orderBy: { sentAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  // Mark messages as read
  const unreadMessages = messages.filter(m => 
    m.senderId !== req.user.id && !m.readAt
  );

  if (unreadMessages.length > 0) {
    await prisma.message.updateMany({
      where: {
        id: { in: unreadMessages.map(m => m.id) },
      },
      data: { readAt: new Date() },
    });

    // Update last read
    await prisma.chatParticipant.update({
      where: {
        chatId_userId: {
          chatId,
          userId: req.user.id,
        },
      },
      data: { lastReadAt: new Date() },
    });
  }

  const total = await prisma.message.count({
    where,
  });

  res.status(200).json({
    success: true,
    data: messages.reverse(),
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getMessageById = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      sender: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      reactions: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      },
      media: true,
      voice: true,
      replyTo: {
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      },
    },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  // Check if user is participant in chat
  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId: message.chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You do not have access to this message', 403);
  }

  res.status(200).json({
    success: true,
    data: message,
  });
};

export const sendMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { content, type = 'TEXT', replyToId, metadata = {} } = req.body;

  // Check if user is participant
  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  // Check if chat is muted
  if (participant.isMuted) {
    // Still allow sending but maybe don't notify
    console.log('User is muted but can still send messages');
  }

  // Handle media files if any
  const mediaFiles = (req as any).files || [];

  const message = await prisma.message.create({
    data: {
      chatId,
      senderId: req.user.id,
      content,
      type,
      replyToId,
      metadata,
      media: {
        create: mediaFiles.map((file: any) => ({
          type: file.type || 'FILE',
          url: file.location || file.url,
          thumbnailUrl: file.thumbnailUrl || null,
          fileName: file.originalname,
          fileSize: file.size,
          mimeType: file.mimetype,
        })),
      },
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
      media: true,
      voice: true,
      replyTo: {
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      },
    },
  });

  // Update chat's last message
  await prisma.chat.update({
    where: { id: chatId },
    data: {
      lastMessageId: message.id,
      lastMessageAt: new Date(),
    },
  });

  // Emit via socket (will be handled by socket handlers)

  res.status(201).json({
    success: true,
    message: 'Message sent successfully',
    data: message,
  });
};

export const editMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;
  const { content } = req.body;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (message.senderId !== req.user.id) {
    throw new AppError('You can only edit your own messages', 403);
  }

  const updated = await prisma.message.update({
    where: { id: messageId },
    data: {
      content,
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
      reactions: true,
      media: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Message updated successfully',
    data: updated,
  });
};

export const deleteMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;
  const { forEveryone = false } = req.body;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      chat: true,
    },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  if (forEveryone) {
    // Check if user is sender or has admin permissions
    if (message.senderId !== req.user.id) {
      const participant = await prisma.chatParticipant.findUnique({
        where: {
          chatId_userId: {
            chatId: message.chatId,
            userId: req.user.id,
          },
        },
      });

      if (!participant || (participant.role !== 'ADMIN' && participant.role !== 'OWNER')) {
        throw new AppError('You do not have permission to delete this message', 403);
      }
    }

    await prisma.message.update({
      where: { id: messageId },
      data: { isDeleted: true },
    });
  } else {
    // Delete only for current user (hide message)
    // You might want to create a separate table for user-specific deletions
    // For now, we'll mark it as deleted for the user in a separate field
    // Or we can soft delete with a user-specific flag
    await prisma.message.update({
      where: { id: messageId },
      data: { isDeleted: true },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Message deleted successfully',
  });
};

export const forwardMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;
  const { chatId } = req.body;

  const originalMessage = await prisma.message.findUnique({
    where: { id: messageId },
    include: {
      media: true,
    },
  });

  if (!originalMessage) {
    throw new AppError('Message not found', 404);
  }

  // Check if user is participant in target chat
  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in the target chat', 403);
  }

  const forwardedMessage = await prisma.message.create({
    data: {
      chatId,
      senderId: req.user.id,
      content: originalMessage.content,
      type: originalMessage.type,
      isForwarded: true,
      metadata: {
        forwardedFrom: {
          chatId: originalMessage.chatId,
          messageId: originalMessage.id,
          senderId: originalMessage.senderId,
        },
      },
      media: {
        create: originalMessage.media.map((media: any) => ({
          type: media.type,
          url: media.url,
          thumbnailUrl: media.thumbnailUrl,
          fileName: media.fileName,
          fileSize: media.fileSize,
          mimeType: media.mimeType,
        })),
      },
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
      media: true,
    },
  });

  // Update chat's last message
  await prisma.chat.update({
    where: { id: chatId },
    data: {
      lastMessageId: forwardedMessage.id,
      lastMessageAt: new Date(),
    },
  });

  res.status(201).json({
    success: true,
    message: 'Message forwarded successfully',
    data: forwardedMessage,
  });
};

export const scheduleMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { content, scheduledFor, type = 'TEXT' } = req.body;

  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const scheduledDate = new Date(scheduledFor);
  if (scheduledDate <= new Date()) {
    throw new AppError('Scheduled time must be in the future', 400);
  }

  const message = await prisma.message.create({
    data: {
      chatId,
      senderId: req.user.id,
      content,
      type,
      scheduledFor: scheduledDate,
      metadata: { scheduled: true },
    },
  });

  // TODO: Add to job queue for scheduled sending

  res.status(201).json({
    success: true,
    message: 'Message scheduled successfully',
    data: message,
  });
};

export const reactToMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;
  const { emoji } = req.body;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  // Check if user is participant in chat
  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId: message.chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  // Check if reaction already exists
  const existingReaction = await prisma.messageReaction.findUnique({
    where: {
      messageId_userId_emoji: {
        messageId,
        userId: req.user.id,
        emoji,
      },
    },
  });

  let reaction;
  if (existingReaction) {
    // Remove reaction
    await prisma.messageReaction.delete({
      where: { id: existingReaction.id },
    });
    reaction = { removed: true };
  } else {
    // Add reaction
    reaction = await prisma.messageReaction.create({
      data: {
        messageId,
        userId: req.user.id,
        emoji,
      },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Reaction updated successfully',
    data: reaction,
  });
};

export const getMessageReactions = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;

  const reactions = await prisma.messageReaction.findMany({
    where: { messageId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
    },
  });

  // Group by emoji
  const grouped = reactions.reduce((acc: any, reaction) => {
    if (!acc[reaction.emoji]) {
      acc[reaction.emoji] = [];
    }
    acc[reaction.emoji].push(reaction.user);
    return acc;
  }, {});

  res.status(200).json({
    success: true,
    data: grouped,
  });
};

export const pinMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  // Check if user has permission
  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId: message.chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant || (participant.role !== 'ADMIN' && participant.role !== 'OWNER')) {
    throw new AppError('You do not have permission to pin messages', 403);
  }

  await prisma.message.update({
    where: { id: messageId },
    data: {
      metadata: { isPinned: true },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Message pinned successfully',
  });
};

export const unpinMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId: message.chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant || (participant.role !== 'ADMIN' && participant.role !== 'OWNER')) {
    throw new AppError('You do not have permission to unpin messages', 403);
  }

  await prisma.message.update({
    where: { id: messageId },
    data: {
      metadata: { isPinned: false },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Message unpinned successfully',
  });
};

export const starMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;

  const message = await prisma.message.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new AppError('Message not found', 404);
  }

  await prisma.starredMessage.create({
    data: {
      userId: req.user.id,
      messageId,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Message starred successfully',
  });
};

export const unstarMessage = async (req: AuthenticatedRequest, res: Response) => {
  const { messageId } = req.params;

  await prisma.starredMessage.deleteMany({
    where: {
      userId: req.user.id,
      messageId,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Message unstarred successfully',
  });
};

export const getStarredMessages = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0 } = req.query;

  const starred = await prisma.starredMessage.findMany({
    where: { userId: req.user.id },
    include: {
      message: {
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
            },
          },
          chat: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          media: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  res.status(200).json({
    success: true,
    data: starred.map(s => s.message),
    pagination: {
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const searchMessages = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId, query, limit = 50, offset = 0 } = req.query;

  if (!query || typeof query !== 'string') {
    throw new AppError('Search query is required', 400);
  }

  const where: any = {
    content: { contains: query, mode: 'insensitive' },
    isDeleted: false,
  };

  if (chatId) {
    where.chatId = chatId as string;
    
    // Check if user is participant
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        chatId_userId: {
          chatId: chatId as string,
          userId: req.user.id,
        },
      },
    });

    if (!participant) {
      throw new AppError('You are not a participant in this chat', 403);
    }
  } else {
    // Search in all user's chats
    const userChats = await prisma.chatParticipant.findMany({
      where: { userId: req.user.id },
      select: { chatId: true },
    });

    where.chatId = { in: userChats.map(c => c.chatId) };
  }

  const messages = await prisma.message.findMany({
    where,
    include: {
      sender: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      chat: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      media: true,
    },
    orderBy: { sentAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.message.count({ where });

  res.status(200).json({
    success: true,
    data: messages,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getMediaMessages = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const messages = await prisma.message.findMany({
    where: {
      chatId,
      isDeleted: false,
      media: {
        some: {},
      },
    },
    include: {
      sender: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
      media: true,
    },
    orderBy: { sentAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  res.status(200).json({
    success: true,
    data: messages,
    pagination: {
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getVoiceMessages = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { limit = 50, offset = 0 } = req.query;

  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const messages = await prisma.message.findMany({
    where: {
      chatId,
      isDeleted: false,
      type: 'VOICE',
    },
    include: {
      sender: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
      voice: true,
    },
    orderBy: { sentAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  res.status(200).json({
    success: true,
    data: messages,
    pagination: {
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};