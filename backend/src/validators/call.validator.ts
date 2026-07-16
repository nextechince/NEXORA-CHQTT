import { z } from 'zod';

export const initiateCallSchema = z.object({
  body: z.object({
    chatId: z.string().cuid('Invalid chat ID'),
    type: z.enum(['VOICE', 'VIDEO']),
    participantIds: z.array(z.string().cuid('Invalid user ID')).min(1),
  }),
});