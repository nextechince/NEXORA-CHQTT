import { z } from 'zod';

export const mediaIdSchema = z.object({
  params: z.object({
    mediaId: z.string().cuid('Invalid media ID'),
  }),
});