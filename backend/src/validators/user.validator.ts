import { z } from 'zod';

export const updateProfileSchema = z.object({
  body: z.object({
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
    displayName: z.string().min(1).max(50).optional(),
  }),
});

export const updateUsernameSchema = z.object({
  body: z.object({
    username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  }),
});

export const updateBioSchema = z.object({
  body: z.object({
    bio: z.string().max(500).optional(),
  }),
});

export const blockUserSchema = z.object({
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
});

export const privacySettingsSchema = z.object({
  body: z.object({
    privacy: z.object({
      lastSeen: z.enum(['everyone', 'contacts', 'nobody']).optional(),
      profilePhoto: z.enum(['everyone', 'contacts', 'nobody']).optional(),
      status: z.enum(['everyone', 'contacts', 'nobody']).optional(),
      readReceipts: z.boolean().optional(),
    }),
  }),
});