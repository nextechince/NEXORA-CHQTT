import { z } from 'zod';

export const banUserSchema = z.object({
  params: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
  body: z.object({
    reason: z.string().min(1).max(500),
    duration: z.string().optional(),
  }),
});

export const resolveReportSchema = z.object({
  params: z.object({
    reportId: z.string().cuid('Invalid report ID'),
  }),
  body: z.object({
    resolution: z.string().min(1).max(500),
  }),
});

export const broadcastNotificationSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(100),
    body: z.string().min(1).max(500),
    data: z.record(z.string()).optional(),
    targetUsers: z.array(z.string().cuid('Invalid user ID')).optional(),
  }),
});