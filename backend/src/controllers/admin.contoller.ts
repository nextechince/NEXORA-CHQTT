import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';
import { supabase } from '../config/supabase';
import { env } from '../config/env';

export const getDashboardStats = async (req: AuthenticatedRequest, res: Response) => {
  const [
    totalUsers,
    activeUsers,
    totalChats,
    totalGroups,
    totalChannels,
    totalMessages,
    totalReports,
    pendingReports,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({
      where: {
        lastSeen: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
    }),
    prisma.chat.count(),
    prisma.group.count(),
    prisma.channel.count(),
    prisma.message.count(),
    prisma.report.count(),
    prisma.report.count({
      where: { status: 'PENDING' },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalUsers,
      activeUsers,
      totalChats,
      totalGroups,
      totalChannels,
      totalMessages,
      totalReports,
      pendingReports,
    },
  });
};

export const getUsers = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0, search, status } = req.query;

  const where: any = {};

  if (search) {
    where.OR = [
      { username: { contains: search as string, mode: 'insensitive' } },
      { displayName: { contains: search as string, mode: 'insensitive' } },
      { phoneNumber: { contains: search as string } },
    ];
  }

  if (status === 'active') {
    where.isActive = true;
  } else if (status === 'blocked') {
    where.isBlocked = true;
  }

  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      phoneNumber: true,
      username: true,
      displayName: true,
      bio: true,
      profilePhoto: true,
      status: true,
      lastSeen: true,
      isVerified: true,
      isActive: true,
      isBlocked: true,
      createdAt: true,
      _count: {
        select: {
          sentMessages: true,
          groups: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.user.count({ where });

  res.status(200).json({
    success: true,
    data: users,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getUserDetails = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      sessions: {
        where: { isValid: true },
      },
      devices: {
        where: { isActive: true },
      },
      reports: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      _count: {
        select: {
          sentMessages: true,
          chats: true,
          groups: true,
          channels: true,
          calls: true,
        },
      },
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user,
  });
};

export const updateUserStatus = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { isActive } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.id === req.user.id) {
    throw new AppError('Cannot update your own status', 400);
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isActive },
  });

  res.status(200).json({
    success: true,
    message: `User ${isActive ? 'activated' : 'deactivated'} successfully`,
  });
};

export const deleteUser = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.id === req.user.id) {
    throw new AppError('Cannot delete your own account', 400);
  }

  await prisma.user.delete({
    where: { id: userId },
  });

  res.status(200).json({
    success: true,
    message: 'User deleted successfully',
  });
};

export const banUser = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;
  const { reason, duration } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (user.id === req.user.id) {
    throw new AppError('Cannot ban yourself', 400);
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      isBlocked: true,
    },
  });

  await prisma.report.create({
    data: {
      reporterId: req.user.id,
      reportedUserId: userId,
      reason: `Banned: ${reason}`,
      description: `Duration: ${duration || 'permanent'}`,
      status: 'RESOLVED',
      resolvedAt: new Date(),
      resolvedBy: req.user.id,
    },
  });

  res.status(200).json({
    success: true,
    message: 'User banned successfully',
  });
};

export const unbanUser = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      isBlocked: false,
    },
  });

  res.status(200).json({
    success: true,
    message: 'User unbanned successfully',
  });
};

export const getReports = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0, status } = req.query;

  const where: any = {};
  if (status) {
    where.status = status;
  }

  const reports = await prisma.report.findMany({
    where,
    include: {
      reporter: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
      reportedUser: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
      reportedGroup: {
        select: {
          id: true,
          name: true,
        },
      },
      reportedChannel: {
        select: {
          id: true,
          name: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.report.count({ where });

  res.status(200).json({
    success: true,
    data: reports,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getReportById = async (req: AuthenticatedRequest, res: Response) => {
  const { reportId } = req.params;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
    include: {
      reporter: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      reportedUser: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      reportedGroup: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
      reportedChannel: {
        select: {
          id: true,
          name: true,
          description: true,
        },
      },
    },
  });

  if (!report) {
    throw new AppError('Report not found', 404);
  }

  res.status(200).json({
    success: true,
    data: report,
  });
};

export const resolveReport = async (req: AuthenticatedRequest, res: Response) => {
  const { reportId } = req.params;
  const { resolution } = req.body;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    throw new AppError('Report not found', 404);
  }

  await prisma.report.update({
    where: { id: reportId },
    data: {
      status: 'RESOLVED',
      resolvedAt: new Date(),
      resolvedBy: req.user.id,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Report resolved successfully',
    data: { resolution },
  });
};

export const rejectReport = async (req: AuthenticatedRequest, res: Response) => {
  const { reportId } = req.params;

  const report = await prisma.report.findUnique({
    where: { id: reportId },
  });

  if (!report) {
    throw new AppError('Report not found', 404);
  }

  await prisma.report.update({
    where: { id: reportId },
    data: {
      status: 'REJECTED',
      resolvedAt: new Date(),
      resolvedBy: req.user.id,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Report rejected successfully',
  });
};

export const getGroups = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0, search } = req.query;

  const where: any = {};
  if (search) {
    where.name = { contains: search as string, mode: 'insensitive' };
  }

  const groups = await prisma.group.findMany({
    where,
    include: {
      _count: {
        select: {
          members: true,
        },
      },
      chat: {
        select: {
          lastMessageAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.group.count({ where });

  res.status(200).json({
    success: true,
    data: groups,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getGroupDetails = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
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
      chat: {
        include: {
          messages: {
            orderBy: { sentAt: 'desc' },
            take: 10,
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
      polls: true,
      events: {
        where: {
          startTime: {
            gt: new Date(),
          },
        },
        orderBy: { startTime: 'asc' },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  res.status(200).json({
    success: true,
    data: group,
  });
};

export const deleteGroup = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  await prisma.group.delete({
    where: { id: groupId },
  });

  res.status(200).json({
    success: true,
    message: 'Group deleted successfully',
  });
};

export const getChannels = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0, search } = req.query;

  const where: any = {};
  if (search) {
    where.name = { contains: search as string, mode: 'insensitive' };
  }

  const channels = await prisma.channel.findMany({
    where,
    include: {
      _count: {
        select: {
          subscribers: true,
        },
      },
      chat: {
        select: {
          lastMessageAt: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.channel.count({ where });

  res.status(200).json({
    success: true,
    data: channels,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getChannelDetails = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      subscribers: {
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
      posts: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
          comments: {
            include: {
              author: {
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
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  res.status(200).json({
    success: true,
    data: channel,
  });
};

export const deleteChannel = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  await prisma.channel.delete({
    where: { id: channelId },
  });

  res.status(200).json({
    success: true,
    message: 'Channel deleted successfully',
  });
};

export const getAnalytics = async (req: AuthenticatedRequest, res: Response) => {
  const { period = '7d' } = req.query;

  const days = period === '30d' ? 30 : period === '7d' ? 7 : 1;
  const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [messages, users, groups, channels] = await Promise.all([
    prisma.message.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
      },
      _count: true,
      orderBy: { createdAt: 'asc' },
    }),
    prisma.user.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
      },
      _count: true,
      orderBy: { createdAt: 'asc' },
    }),
    prisma.group.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
      },
      _count: true,
      orderBy: { createdAt: 'asc' },
    }),
    prisma.channel.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: { gte: startDate },
      },
      _count: true,
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      messages,
      users,
      groups,
      channels,
      period: days,
    },
  });
};

export const getSystemLogs = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 100, offset = 0, level } = req.query;

  res.status(200).json({
    success: true,
    data: {
      logs: [],
      pagination: {
        total: 0,
        limit: Number(limit),
        offset: Number(offset),
      },
    },
  });
};

export const getStorageStats = async (req: AuthenticatedRequest, res: Response) => {
  const totalMedia = await prisma.media.count();
  
  const totalSize = await prisma.media.aggregate({
    _sum: {
      fileSize: true,
    },
  });

  const byType = await prisma.media.groupBy({
    by: ['type'],
    _count: true,
    _sum: {
      fileSize: true,
    },
  });

  res.status(200).json({
    success: true,
    data: {
      totalFiles: totalMedia,
      totalSize: totalSize._sum.fileSize || 0,
      byType,
    },
  });
};

export const getActiveUsers = async (req: AuthenticatedRequest, res: Response) => {
  const { period = '24h' } = req.query;

  const hours = period === '7d' ? 168 : period === '24h' ? 24 : 1;
  const startDate = new Date(Date.now() - hours * 60 * 60 * 1000);

  const activeUsers = await prisma.user.findMany({
    where: {
      lastSeen: {
        gte: startDate,
      },
    },
    select: {
      id: true,
      username: true,
      displayName: true,
      profilePhoto: true,
      lastSeen: true,
      status: true,
    },
    orderBy: { lastSeen: 'desc' },
    take: 100,
  });

  res.status(200).json({
    success: true,
    data: {
      count: activeUsers.length,
      users: activeUsers,
      period: hours,
    },
  });
};

export const sendBroadcastNotification = async (req: AuthenticatedRequest, res: Response) => {
  const { title, body, data, targetUsers } = req.body;

  let users: any[] = [];

  if (targetUsers && targetUsers.length > 0) {
    users = await prisma.user.findMany({
      where: {
        id: { in: targetUsers },
        isActive: true,
        isBlocked: false,
      },
    });
  } else {
    users = await prisma.user.findMany({
      where: {
        isActive: true,
        isBlocked: false,
      },
    });
  }

  // Store notifications in database
  for (const user of users) {
    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'ADMIN',
        title,
        body,
        data: {
          broadcast: true,
          ...data,
        },
      },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Broadcast notification sent successfully',
    data: {
      totalUsers: users.length,
      notificationsSent: users.length,
    },
  });
};
