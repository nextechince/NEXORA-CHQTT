import { z } from 'zod';

export const createChannelSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    avatar: z.string().url().optional(),
    isPublic: z.boolean().optional(),
    isPrivate: z.boolean().optional(),
  }),
});

export const updateChannelSchema = z.object({
  params: z.object({
    channelId: z.string().cuid('Invalid channel ID'),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    avatar: z.string().url().optional(),
    isPublic: z.boolean().optional(),
    isPrivate: z.boolean().optional(),
  }),
});

export const createChannelPostSchema = z.object({
  params: z.object({
    channelId: z.string().cuid('Invalid channel ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(4096),
    media: z.array(z.string().url()).optional(),
  }),
});

export const updateChannelPostSchema = z.object({
  params: z.object({
    channelId: z.string().cuid('Invalid channel ID'),
    postId: z.string().cuid('Invalid post ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(4096),
  }),
});

export const scheduleChannelPostSchema = z.object({
  params: z.object({
    channelId: z.string().cuid('Invalid channel ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(4096),
    scheduledAt: z.string().datetime(),
  }),
});

export const createChannelCommentSchema = z.object({
  params: z.object({
    channelId: z.string().cuid('Invalid channel ID'),
    postId: z.string().cuid('Invalid post ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(1000),
  }),
});