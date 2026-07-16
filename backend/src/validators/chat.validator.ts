import { z } from 'zod';

export const createPrivateChatSchema = z.object({
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
});

export const createGroupChatSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    avatar: z.string().url().optional(),
    memberIds: z.array(z.string().cuid('Invalid user ID')).min(1),
    isPublic: z.boolean().optional(),
  }),
});

export const updateChatSchema = z.object({
  params: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    avatar: z.string().url().optional(),
  }),
});

export const addParticipantSchema = z.object({
  params: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
  }),
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
});

export const updateParticipantRoleSchema = z.object({
  params: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
    userId: z.string().cuid('Invalid user ID'),
  }),
  body: z.object({
    role: z.enum(['OWNER', 'ADMIN', 'MODERATOR', 'MEMBER']),
  }),
});

export const searchChatsSchema = z.object({
  query: z.object({
    query: z.string().min(1),
    limit: z.string().regex(/^\d+$/).optional(),
    offset: z.string().regex(/^\d+$/).optional(),
  }),
});