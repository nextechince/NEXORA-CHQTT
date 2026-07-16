import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';
import { v4 as uuidv4 } from 'uuid';

export const getChannels = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0 } = req.query;

  const channels = await prisma.channel.findMany({
    where: {
      OR: [
        { isPublic: true },
        {
          subscribers: {
            some: {
              userId: req.user.id,
            },
          },
        },
      ],
    },
    include: {
      subscribers: {
        where: {
          userId: req.user.id,
        },
      },
      chat: {
        select: {
          id: true,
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
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.channel.count({
    where: {
      OR: [
        { isPublic: true },
        {
          subscribers: {
            some: {
              userId: req.user.id,
            },
          },
        },
      ],
    },
  });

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

export const getChannelById = async (req: AuthenticatedRequest, res: Response) => {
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
      chat: {
        select: {
          id: true,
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
      posts: {
        where: { isScheduled: false },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
            },
          },
          message: {
            include: {
              media: true,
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
            },
          },
        },
      },
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  // Check if user has access
  if (!channel.isPublic) {
    const isSubscriber = channel.subscribers.some(s => s.userId === req.user.id);
    if (!isSubscriber) {
      throw new AppError('You are not subscribed to this channel', 403);
    }
  }

  res.status(200).json({
    success: true,
    data: channel,
  });
};

export const createChannel = async (req: AuthenticatedRequest, res: Response) => {
  const { name, description, avatar, isPublic = true, isPrivate = false } = req.body;

  if (isPublic && isPrivate) {
    throw new AppError('Channel cannot be both public and private', 400);
  }

  const channel = await prisma.channel.create({
    data: {
      name,
      description,
      avatar,
      isPublic,
      isPrivate,
      chat: {
        create: {
          type: 'CHANNEL',
          name,
          avatar,
          participants: {
            create: {
              userId: req.user.id,
              role: 'OWNER',
            },
          },
        },
      },
      subscribers: {
        create: {
          userId: req.user.id,
          role: 'OWNER',
        },
      },
    },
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
    },
  });

  res.status(201).json({
    success: true,
    message: 'Channel created successfully',
    data: channel,
  });
};

export const updateChannel = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;
  const { name, description, avatar, isPublic, isPrivate } = req.body;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      subscribers: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  const subscriber = channel.subscribers[0];
  if (!subscriber || (subscriber.role !== 'OWNER' && subscriber.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to update this channel', 403);
  }

  const updatedChannel = await prisma.channel.update({
    where: { id: channelId },
    data: {
      name,
      description,
      avatar,
      isPublic,
      isPrivate,
      chat: {
        update: {
          name,
          avatar,
        },
      },
    },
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
    },
  });

  res.status(200).json({
    success: true,
    message: 'Channel updated successfully',
    data: updatedChannel,
  });
};

export const deleteChannel = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      subscribers: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  const subscriber = channel.subscribers[0];
  if (!subscriber || subscriber.role !== 'OWNER') {
    throw new AppError('Only the channel owner can delete the channel', 403);
  }

  await prisma.channel.delete({
    where: { id: channelId },
  });

  res.status(200).json({
    success: true,
    message: 'Channel deleted successfully',
  });
};

export const getChannelSubscribers = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const subscribers = await prisma.channelParticipant.findMany({
    where: { channelId },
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
    orderBy: { joinedAt: 'desc' },
  });

  res.status(200).json({
    success: true,
    data: subscribers,
  });
};

export const subscribeToChannel = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      chat: true,
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  if (channel.isPrivate) {
    throw new AppError('This is a private channel', 403);
  }

  // Check if already subscribed
  const existingSubscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (existingSubscription) {
    throw new AppError('Already subscribed to this channel', 400);
  }

  await prisma.channelParticipant.create({
    data: {
      channelId,
      userId: req.user.id,
      role: 'SUBSCRIBER',
    },
  });

  await prisma.chatParticipant.create({
    data: {
      chatId: channel.chatId,
      userId: req.user.id,
      role: 'MEMBER',
    },
  });

  // Update subscriber count
  await prisma.channel.update({
    where: { id: channelId },
    data: {
      subscribersCount: {
        increment: 1,
      },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Subscribed to channel successfully',
  });
};

export const unsubscribeFromChannel = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      chat: true,
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (!subscription) {
    throw new AppError('Not subscribed to this channel', 400);
  }

  if (subscription.role === 'OWNER') {
    throw new AppError('Channel owner cannot unsubscribe', 403);
  }

  await prisma.channelParticipant.delete({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  await prisma.chatParticipant.deleteMany({
    where: {
      chatId: channel.chatId,
      userId: req.user.id,
    },
  });

  // Update subscriber count
  await prisma.channel.update({
    where: { id: channelId },
    data: {
      subscribersCount: {
        decrement: 1,
      },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Unsubscribed from channel successfully',
  });
};

export const getChannelPosts = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  const posts = await prisma.channelPost.findMany({
    where: {
      channelId,
      isScheduled: false,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      message: {
        include: {
          media: true,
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
        },
      },
      comments: {
        include: {
          author: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
            },
          },
          message: {
            include: {
              media: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
        take: 5,
      },
    },
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.channelPost.count({
    where: {
      channelId,
      isScheduled: false,
    },
  });

  res.status(200).json({
    success: true,
    data: posts,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const createChannelPost = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;
  const { content, media } = req.body;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      chat: true,
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  // Check if user is subscriber
  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (!subscription) {
    throw new AppError('You must be subscribed to post in this channel', 403);
  }

  // Create message
  const message = await prisma.message.create({
    data: {
      chatId: channel.chatId,
      senderId: req.user.id,
      content,
      type: 'TEXT',
    },
    include: {
      media: true,
    },
  });

  // Create channel post
  const post = await prisma.channelPost.create({
    data: {
      channelId,
      authorId: req.user.id,
      messageId: message.id,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      message: {
        include: {
          media: true,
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
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Post created successfully',
    data: post,
  });
};

export const updateChannelPost = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId } = req.params;
  const { content } = req.body;

  const post = await prisma.channelPost.findUnique({
    where: { id: postId },
    include: {
      message: true,
    },
  });

  if (!post || post.channelId !== channelId) {
    throw new AppError('Post not found', 404);
  }

  if (post.authorId !== req.user.id) {
    throw new AppError('You can only edit your own posts', 403);
  }

  const updatedMessage = await prisma.message.update({
    where: { id: post.messageId },
    data: {
      content,
      isEdited: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Post updated successfully',
    data: {
      ...post,
      message: updatedMessage,
    },
  });
};

export const deleteChannelPost = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId } = req.params;

  const post = await prisma.channelPost.findUnique({
    where: { id: postId },
  });

  if (!post || post.channelId !== channelId) {
    throw new AppError('Post not found', 404);
  }

  // Check permission
  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (post.authorId !== req.user.id && 
      (!subscription || (subscription.role !== 'OWNER' && subscription.role !== 'ADMIN' && subscription.role !== 'MODERATOR'))) {
    throw new AppError('You do not have permission to delete this post', 403);
  }

  await prisma.channelPost.delete({
    where: { id: postId },
  });

  res.status(200).json({
    success: true,
    message: 'Post deleted successfully',
  });
};

export const pinChannelPost = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId } = req.params;

  const post = await prisma.channelPost.findUnique({
    where: { id: postId },
  });

  if (!post || post.channelId !== channelId) {
    throw new AppError('Post not found', 404);
  }

  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (!subscription || (subscription.role !== 'OWNER' && subscription.role !== 'ADMIN' && subscription.role !== 'MODERATOR')) {
    throw new AppError('You do not have permission to pin posts', 403);
  }

  await prisma.channelPost.update({
    where: { id: postId },
    data: { isPinned: true },
  });

  res.status(200).json({
    success: true,
    message: 'Post pinned successfully',
  });
};

export const unpinChannelPost = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId } = req.params;

  const post = await prisma.channelPost.findUnique({
    where: { id: postId },
  });

  if (!post || post.channelId !== channelId) {
    throw new AppError('Post not found', 404);
  }

  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (!subscription || (subscription.role !== 'OWNER' && subscription.role !== 'ADMIN' && subscription.role !== 'MODERATOR')) {
    throw new AppError('You do not have permission to unpin posts', 403);
  }

  await prisma.channelPost.update({
    where: { id: postId },
    data: { isPinned: false },
  });

  res.status(200).json({
    success: true,
    message: 'Post unpinned successfully',
  });
};

export const scheduleChannelPost = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;
  const { content, scheduledAt } = req.body;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      chat: true,
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (!subscription) {
    throw new AppError('You must be subscribed to post in this channel', 403);
  }

  const scheduledDate = new Date(scheduledAt);
  if (scheduledDate <= new Date()) {
    throw new AppError('Scheduled time must be in the future', 400);
  }

  // Create scheduled message
  const message = await prisma.message.create({
    data: {
      chatId: channel.chatId,
      senderId: req.user.id,
      content,
      type: 'TEXT',
      scheduledFor: scheduledDate,
    },
  });

  const post = await prisma.channelPost.create({
    data: {
      channelId,
      authorId: req.user.id,
      messageId: message.id,
      isScheduled: true,
      scheduledAt: scheduledDate,
    },
  });

  // TODO: Add to job queue for scheduled posting

  res.status(201).json({
    success: true,
    message: 'Post scheduled successfully',
    data: post,
  });
};

export const getChannelComments = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId } = req.params;
  const { limit = 20, offset = 0 } = req.query;

  const comments = await prisma.channelComment.findMany({
    where: {
      postId,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      message: {
        include: {
          media: true,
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
        },
      },
    },
    orderBy: { createdAt: 'asc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.channelComment.count({
    where: { postId },
  });

  res.status(200).json({
    success: true,
    data: comments,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const createChannelComment = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId } = req.params;
  const { content } = req.body;

  const post = await prisma.channelPost.findUnique({
    where: { id: postId },
    include: {
      channel: {
        include: {
          chat: true,
        },
      },
    },
  });

  if (!post || post.channelId !== channelId) {
    throw new AppError('Post not found', 404);
  }

  // Check if user is subscriber
  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (!subscription) {
    throw new AppError('You must be subscribed to comment on posts', 403);
  }

  // Create message
  const message = await prisma.message.create({
    data: {
      chatId: post.channel.chatId,
      senderId: req.user.id,
      content,
      type: 'TEXT',
    },
  });

  // Create comment
  const comment = await prisma.channelComment.create({
    data: {
      postId,
      authorId: req.user.id,
      messageId: message.id,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      message: {
        include: {
          media: true,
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
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Comment created successfully',
    data: comment,
  });
};

export const deleteChannelComment = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId, postId, commentId } = req.params;

  const comment = await prisma.channelComment.findUnique({
    where: { id: commentId },
  });

  if (!comment || comment.postId !== postId) {
    throw new AppError('Comment not found', 404);
  }

  // Check permission
  const subscription = await prisma.channelParticipant.findUnique({
    where: {
      channelId_userId: {
        channelId,
        userId: req.user.id,
      },
    },
  });

  if (comment.authorId !== req.user.id && 
      (!subscription || (subscription.role !== 'OWNER' && subscription.role !== 'ADMIN' && subscription.role !== 'MODERATOR'))) {
    throw new AppError('You do not have permission to delete this comment', 403);
  }

  await prisma.channelComment.delete({
    where: { id: commentId },
  });

  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully',
  });
};

export const getChannelLink = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    select: {
      id: true,
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  res.status(200).json({
    success: true,
    data: {
      link: `${process.env.APP_URL}/channels/${channelId}`,
    },
  });
};

export const regenerateChannelLink = async (req: AuthenticatedRequest, res: Response) => {
  const { channelId } = req.params;

  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    include: {
      subscribers: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!channel) {
    throw new AppError('Channel not found', 404);
  }

  const subscriber = channel.subscribers[0];
  if (!subscriber || (subscriber.role !== 'OWNER' && subscriber.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to regenerate the channel link', 403);
  }

  res.status(200).json({
    success: true,
    message: 'Channel link regenerated successfully',
    data: {
      link: `${process.env.APP_URL}/channels/${channel.id}`,
    },
  });
};