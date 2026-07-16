import { z } from 'zod';

export const sendMessageSchema = z.object({
  params: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
  }),
  body: z.object({
    content: z.string().max(4096).optional(),
    type: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'VOICE', 'LOCATION', 'CONTACT', 'STICKER', 'GIF', 'POLL', 'EVENT', 'CALL', 'SYSTEM']).optional(),
    replyToId: z.string().cuid('Invalid message ID').optional(),
    metadata: z.record(z.any()).optional(),
  }),
});

export const editMessageSchema = z.object({
  params: z.object({
    messageId: z.string().cuid('Invalid message ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(4096),
  }),
});

export const forwardMessageSchema = z.object({
  params: z.object({
    messageId: z.string().cuid('Invalid message ID'),
  }),
  body: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
  }),
});

export const scheduleMessageSchema = z.object({
  params: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
  }),
  body: z.object({
    content: z.string().min(1).max(4096),
    scheduledFor: z.string().datetime(),
    type: z.enum(['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'FILE', 'VOICE', 'LOCATION', 'CONTACT', 'STICKER', 'GIF']).optional(),
  }),
});

export const reactMessageSchema = z.object({
  params: z.object({
    messageId: z.string().cuid('Invalid message ID'),
  }),
  body: z.object({
    emoji: z.string().emoji('Invalid emoji'),
  }),
});

export const searchMessagesSchema = z.object({
  query: z.object({
    chatId: z.string().cuid('Invalid chat ID').optional(),
    query: z.string().min(1),
    limit: z.string().regex(/^\d+$/).optional(),
    offset: z.string().regex(/^\d+$/).optional(),
  }),
});