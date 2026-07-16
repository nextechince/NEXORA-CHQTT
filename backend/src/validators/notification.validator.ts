import { z } from 'zod';

export const registerDeviceSchema = z.object({
  body: z.object({
    deviceName: z.string().min(1).max(100),
    deviceType: z.enum(['WEB', 'ANDROID', 'IOS']),
    pushToken: z.string().optional(),
  }),
});

export const updatePreferencesSchema = z.object({
  body: z.object({
    preferences: z.object({
      messages: z.boolean().optional(),
      calls: z.boolean().optional(),
      groupInvites: z.boolean().optional(),
      mentions: z.boolean().optional(),
      reactions: z.boolean().optional(),
      system: z.boolean().optional(),
    }),
  }),
});