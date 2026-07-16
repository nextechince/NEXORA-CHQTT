import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';

export const getChats = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0 } = req.query;

  const chats = await prisma.chat.findMany({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
      isArchived: false,
    },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
              status: true,
            },
          },
        },
      },
      lastMessage: {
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
      group: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
      channel: {
        select: {
          id: true,
          name: true,
          avatar: true,
        },
      },
    },
    orderBy: { lastMessageAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.chat.count({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
      isArchived: false,
    },
  });

  res.status(200).json({
    success: true,
    data: chats,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getChatById = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
              status: true,
            },
          },
        },
      },
      lastMessage: {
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
      group: {
        select: {
          id: true,
          name: true,
          avatar: true,
          description: true,
          isPublic: true,
        },
      },
      channel: {
        select: {
          id: true,
          name: true,
          avatar: true,
          description: true,
          isPublic: true,
        },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  // Check if user is participant
  const isParticipant = chat.participants.some(p => p.userId === req.user.id);
  if (!isParticipant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  res.status(200).json({
    success: true,
    data: chat,
  });
};

export const createPrivateChat = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.body;

  if (userId === req.user.id) {
    throw new AppError('Cannot create a chat with yourself', 400);
  }

  // Check if user exists
  const otherUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, isActive: true, isBlocked: true },
  });

  if (!otherUser || !otherUser.isActive || otherUser.isBlocked) {
    throw new AppError('User not found or inactive', 404);
  }

  // Check if chat already exists
  const existingChat = await prisma.chat.findFirst({
    where: {
      type: 'PRIVATE',
      participants: {
        every: {
          userId: { in: [req.user.id, userId] },
        },
      },
    },
    include: {
      participants: {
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
      },
    },
  });

  if (existingChat) {
    return res.status(200).json({
      success: true,
      message: 'Chat already exists',
      data: existingChat,
    });
  }

  // Create new chat
  const chat = await prisma.chat.create({
    data: {
      type: 'PRIVATE',
      participants: {
        create: [
          { userId: req.user.id },
          { userId: userId },
        ],
      },
    },
    include: {
      participants: {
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
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Chat created successfully',
    data: chat,
  });
};

export const createGroupChat = async (req: AuthenticatedRequest, res: Response) => {
  const { name, description, avatar, memberIds, isPublic = false } = req.body;

  if (!memberIds || memberIds.length === 0) {
    throw new AppError('At least one member is required', 400);
  }

  // Check if all members exist
  const members = await prisma.user.findMany({
    where: {
      id: { in: [req.user.id, ...memberIds] },
      isActive: true,
      isBlocked: false,
    },
  });

  if (members.length !== memberIds.length + 1) {
    throw new AppError('Some users not found or inactive', 404);
  }

  // Create group chat
  const chat = await prisma.chat.create({
    data: {
      type: 'GROUP',
      name,
      avatar,
      group: {
        create: {
          name,
          description,
          isPublic,
          members: {
            create: [
              { userId: req.user.id, role: 'OWNER' },
              ...memberIds.map((id: string) => ({ 
                userId: id, 
                role: 'MEMBER' 
              })),
            ],
          },
        },
      },
      participants: {
        create: [
          { userId: req.user.id, role: 'OWNER' },
          ...memberIds.map((id: string) => ({ userId: id })),
        ],
      },
    },
    include: {
      participants: {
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
      },
      group: {
        include: {
          members: {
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
          },
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Group chat created successfully',
    data: chat,
  });
};

export const updateChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { name, avatar } = req.body;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: { userId: req.user.id },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.participants.length === 0) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  // Check if user has permission (owner or admin)
  const participant = chat.participants[0];
  if (participant.role !== 'OWNER' && participant.role !== 'ADMIN') {
    throw new AppError('You do not have permission to update this chat', 403);
  }

  const updatedChat = await prisma.chat.update({
    where: { id: chatId },
    data: {
      name,
      avatar,
      group: chat.type === 'GROUP' ? {
        update: {
          name,
          avatar,
        },
      } : undefined,
    },
    include: {
      participants: {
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
      },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Chat updated successfully',
    data: updatedChat,
  });
};

export const deleteChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: { userId: req.user.id },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.participants.length === 0) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const participant = chat.participants[0];
  if (participant.role !== 'OWNER') {
    throw new AppError('Only the owner can delete this chat', 403);
  }

  await prisma.chat.delete({
    where: { id: chatId },
  });

  res.status(200).json({
    success: true,
    message: 'Chat deleted successfully',
  });
};

export const archiveChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  await prisma.chat.update({
    where: { id: chatId },
    data: { isArchived: true },
  });

  res.status(200).json({
    success: true,
    message: 'Chat archived successfully',
  });
};

export const unarchiveChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  await prisma.chat.update({
    where: { id: chatId },
    data: { isArchived: false },
  });

  res.status(200).json({
    success: true,
    message: 'Chat unarchived successfully',
  });
};

export const pinChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  await prisma.chatParticipant.updateMany({
    where: {
      chatId,
      userId: req.user.id,
    },
    data: { isPinned: true },
  });

  res.status(200).json({
    success: true,
    message: 'Chat pinned successfully',
  });
};

export const unpinChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  await prisma.chatParticipant.updateMany({
    where: {
      chatId,
      userId: req.user.id,
    },
    data: { isPinned: false },
  });

  res.status(200).json({
    success: true,
    message: 'Chat unpinned successfully',
  });
};

export const muteChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  await prisma.chatParticipant.updateMany({
    where: {
      chatId,
      userId: req.user.id,
    },
    data: { isMuted: true },
  });

  res.status(200).json({
    success: true,
    message: 'Chat muted successfully',
  });
};

export const unmuteChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  await prisma.chatParticipant.updateMany({
    where: {
      chatId,
      userId: req.user.id,
    },
    data: { isMuted: false },
  });

  res.status(200).json({
    success: true,
    message: 'Chat unmuted successfully',
  });
};

export const getChatParticipants = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  const participants = await prisma.chatParticipant.findMany({
    where: { chatId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
          status: true,
          lastSeen: true,
        },
      },
    },
  });

  res.status(200).json({
    success: true,
    data: participants,
  });
};

export const addParticipant = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { userId } = req.body;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: { userId: req.user.id },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  const participant = chat.participants[0];
  if (!participant || (participant.role !== 'OWNER' && participant.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to add participants', 403);
  }

  // Check if user is already a participant
  const existingParticipant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId,
      },
    },
  });

  if (existingParticipant) {
    throw new AppError('User is already a participant', 400);
  }

  // Add participant
  await prisma.chatParticipant.create({
    data: {
      chatId,
      userId,
    },
  });

  // If group, also add to group members
  if (chat.type === 'GROUP') {
    const group = await prisma.group.findUnique({
      where: { chatId },
    });

    if (group) {
      await prisma.groupParticipant.create({
        data: {
          groupId: group.id,
          userId,
          role: 'MEMBER',
        },
      });
    }
  }

  res.status(200).json({
    success: true,
    message: 'Participant added successfully',
  });
};

export const removeParticipant = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId, userId } = req.params;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: { userId: req.user.id },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  const participant = chat.participants[0];
  if (!participant || (participant.role !== 'OWNER' && participant.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to remove participants', 403);
  }

  // Remove participant
  await prisma.chatParticipant.deleteMany({
    where: {
      chatId,
      userId,
    },
  });

  // If group, also remove from group members
  if (chat.type === 'GROUP') {
    const group = await prisma.group.findUnique({
      where: { chatId },
    });

    if (group) {
      await prisma.groupParticipant.deleteMany({
        where: {
          groupId: group.id,
          userId,
        },
      });
    }
  }

  res.status(200).json({
    success: true,
    message: 'Participant removed successfully',
  });
};

export const updateParticipantRole = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId, userId } = req.params;
  const { role } = req.body;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: { userId: req.user.id },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  const currentParticipant = chat.participants[0];
  if (!currentParticipant || currentParticipant.role !== 'OWNER') {
    throw new AppError('Only the owner can update roles', 403);
  }

  await prisma.chatParticipant.update({
    where: {
      chatId_userId: {
        chatId,
        userId,
      },
    },
    data: { role },
  });

  // If group, also update group role
  if (chat.type === 'GROUP') {
    const group = await prisma.group.findUnique({
      where: { chatId },
    });

    if (group) {
      await prisma.groupParticipant.update({
        where: {
          groupId_userId: {
            groupId: group.id,
            userId,
          },
        },
        data: { role: role as any },
      });
    }
  }

  res.status(200).json({
    success: true,
    message: 'Participant role updated successfully',
  });
};

export const leaveChat = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: { userId: req.user.id },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.participants.length === 0) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const participant = chat.participants[0];
  if (participant.role === 'OWNER') {
    // Transfer ownership to another participant or delete chat
    const otherParticipants = await prisma.chatParticipant.findMany({
      where: {
        chatId,
        userId: { not: req.user.id },
      },
      orderBy: { joinedAt: 'asc' },
      take: 1,
    });

    if (otherParticipants.length === 0) {
      // Delete chat if no other participants
      await prisma.chat.delete({
        where: { id: chatId },
      });
    } else {
      // Transfer ownership
      await prisma.chatParticipant.update({
        where: {
          chatId_userId: {
            chatId,
            userId: otherParticipants[0].userId,
          },
        },
        data: { role: 'OWNER' },
      });

      // Remove current user
      await prisma.chatParticipant.delete({
        where: {
          chatId_userId: {
            chatId,
            userId: req.user.id,
          },
        },
      });
    }
  } else {
    // Remove current user
    await prisma.chatParticipant.delete({
      where: {
        chatId_userId: {
          chatId,
          userId: req.user.id,
        },
      },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Left chat successfully',
  });
};

export const getPinnedChats = async (req: AuthenticatedRequest, res: Response) => {
  const chats = await prisma.chatParticipant.findMany({
    where: {
      userId: req.user.id,
      isPinned: true,
    },
    include: {
      chat: {
        include: {
          participants: {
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
          },
          lastMessage: {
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
      },
    },
    orderBy: {
      chat: {
        lastMessageAt: 'desc',
      },
    },
  });

  res.status(200).json({
    success: true,
    data: chats.map(c => c.chat),
  });
};

export const getArchivedChats = async (req: AuthenticatedRequest, res: Response) => {
  const chats = await prisma.chat.findMany({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
      isArchived: true,
    },
    include: {
      participants: {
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
      },
      lastMessage: {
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
    orderBy: { lastMessageAt: 'desc' },
  });

  res.status(200).json({
    success: true,
    data: chats,
  });
};

export const searchChats = async (req: AuthenticatedRequest, res: Response) => {
  const { query, limit = 20, offset = 0 } = req.query;

  if (!query || typeof query !== 'string') {
    throw new AppError('Search query is required', 400);
  }

  const chats = await prisma.chat.findMany({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        {
          participants: {
            some: {
              user: {
                OR: [
                  { username: { contains: query, mode: 'insensitive' } },
                  { displayName: { contains: query, mode: 'insensitive' } },
                ],
              },
            },
          },
        },
      ],
    },
    include: {
      participants: {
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
      },
      lastMessage: {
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
    take: Number(limit),
    skip: Number(offset),
  });

  res.status(200).json({
    success: true,
    data: chats,
    pagination: {
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};