import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';

export const getCallHistory = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0 } = req.query;

  const calls = await prisma.call.findMany({
    where: {
      participants: {
        some: {
          userId: req.user.id,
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
      initiator: {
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
    },
    orderBy: { startedAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.call.count({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
    },
  });

  res.status(200).json({
    success: true,
    data: calls,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getCallById = async (req: AuthenticatedRequest, res: Response) => {
  const { callId } = req.params;

  const call = await prisma.call.findUnique({
    where: { id: callId },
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
      initiator: {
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
    },
  });

  if (!call) {
    throw new AppError('Call not found', 404);
  }

  const isParticipant = call.participants.some(p => p.userId === req.user.id);
  if (!isParticipant) {
    throw new AppError('You are not a participant in this call', 403);
  }

  res.status(200).json({
    success: true,
    data: call,
  });
};

export const initiateCall = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId, type, participantIds } = req.body;

  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!chat) {
    throw new AppError('Chat not found', 404);
  }

  if (chat.participants.length === 0) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  // Check if all participants exist and are in the chat
  const participants = await prisma.chatParticipant.findMany({
    where: {
      chatId,
      userId: { in: participantIds },
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
    },
  });

  if (participants.length !== participantIds.length) {
    throw new AppError('Some participants not found in this chat', 404);
  }

  // Create call
  const call = await prisma.call.create({
    data: {
      type,
      chatId,
      initiatorId: req.user.id,
      status: 'INITIATED',
      participants: {
        create: [
          { userId: req.user.id },
          ...participantIds.map((id: string) => ({ userId: id })),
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
      initiator: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
    },
  });

  // Create system message for call
  await prisma.message.create({
    data: {
      chatId,
      senderId: req.user.id,
      content: `Started a ${type.toLowerCase()} call`,
      type: 'CALL',
      metadata: {
        callId: call.id,
        type,
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Call initiated successfully',
    data: call,
  });
};

export const answerCall = async (req: AuthenticatedRequest, res: Response) => {
  const { callId } = req.params;
  const { accepted = true } = req.body;

  const call = await prisma.call.findUnique({
    where: { id: callId },
    include: {
      participants: {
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
    },
  });

  if (!call) {
    throw new AppError('Call not found', 404);
  }

  const participant = call.participants.find(p => p.userId === req.user.id);
  if (!participant) {
    throw new AppError('You are not a participant in this call', 403);
  }

  if (call.status === 'ENDED') {
    throw new AppError('This call has ended', 400);
  }

  if (call.status === 'CONNECTED') {
    throw new AppError('This call is already connected', 400);
  }

  if (accepted) {
    await prisma.call.update({
      where: { id: callId },
      data: {
        status: 'CONNECTED',
        participants: {
          update: {
            where: {
              callId_userId: {
                callId,
                userId: req.user.id,
              },
            },
            data: {
              joinedAt: new Date(),
            },
          },
        },
      },
    });
  } else {
    await prisma.call.update({
      where: { id: callId },
      data: {
        status: 'REJECTED',
        endedAt: new Date(),
      },
    });
  }

  const updatedCall = await prisma.call.findUnique({
    where: { id: callId },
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
      initiator: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
    },
  });

  res.status(200).json({
    success: true,
    message: accepted ? 'Call answered successfully' : 'Call rejected',
    data: updatedCall,
  });
};

export const endCall = async (req: AuthenticatedRequest, res: Response) => {
  const { callId } = req.params;

  const call = await prisma.call.findUnique({
    where: { id: callId },
    include: {
      participants: true,
    },
  });

  if (!call) {
    throw new AppError('Call not found', 404);
  }

  const participant = call.participants.find(p => p.userId === req.user.id);
  if (!participant) {
    throw new AppError('You are not a participant in this call', 403);
  }

  if (call.status === 'ENDED') {
    throw new AppError('This call has already ended', 400);
  }

  const duration = call.startedAt
    ? Math.floor((Date.now() - call.startedAt.getTime()) / 1000)
    : 0;

  await prisma.call.update({
    where: { id: callId },
    data: {
      status: 'ENDED',
      endedAt: new Date(),
      duration,
    },
  });

  // Update participant's left time
  await prisma.callParticipant.update({
    where: {
      callId_userId: {
        callId,
        userId: req.user.id,
      },
    },
    data: {
      leftAt: new Date(),
    },
  });

  res.status(200).json({
    success: true,
    message: 'Call ended successfully',
    data: {
      callId,
      duration,
    },
  });
};

export const getMissedCalls = async (req: AuthenticatedRequest, res: Response) => {
  const missedCalls = await prisma.call.findMany({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
      status: {
        in: ['MISSED', 'REJECTED'],
      },
    },
    include: {
      initiator: {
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
    },
    orderBy: { startedAt: 'desc' },
    take: 20,
  });

  res.status(200).json({
    success: true,
    data: missedCalls,
  });
};

export const deleteCallHistory = async (req: AuthenticatedRequest, res: Response) => {
  const { callId } = req.params;

  const call = await prisma.call.findUnique({
    where: { id: callId },
    include: {
      participants: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!call) {
    throw new AppError('Call not found', 404);
  }

  if (call.participants.length === 0) {
    throw new AppError('You are not a participant in this call', 403);
  }

  await prisma.call.delete({
    where: { id: callId },
  });

  res.status(200).json({
    success: true,
    message: 'Call history deleted successfully',
  });
};

export const clearCallHistory = async (req: AuthenticatedRequest, res: Response) => {
  await prisma.call.deleteMany({
    where: {
      participants: {
        some: {
          userId: req.user.id,
        },
      },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Call history cleared successfully',
  });
};