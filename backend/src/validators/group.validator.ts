import { z } from 'zod';

export const createGroupSchema = z.object({
  body: z.object({
    name: z.string().min(1).max(100),
    description: z.string().max(500).optional(),
    avatar: z.string().url().optional(),
    memberIds: z.array(z.string().cuid('Invalid user ID')).min(1),
    isPublic: z.boolean().optional(),
  }),
});

export const updateGroupSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
  }),
  body: z.object({
    name: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    avatar: z.string().url().optional(),
    isPublic: z.boolean().optional(),
  }),
});

export const addGroupMembersSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
  }),
  body: z.object({
    userIds: z.array(z.string().cuid('Invalid user ID')).min(1),
  }),
});

export const updateMemberRoleSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
    userId: z.string().cuid('Invalid user ID'),
  }),
  body: z.object({
    role: z.enum(['OWNER', 'ADMIN', 'MODERATOR', 'MEMBER']),
  }),
});

export const sendGroupInviteSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
  }),
  body: z.object({
    userId: z.string().cuid('Invalid user ID'),
  }),
});

export const createPollSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
  }),
  body: z.object({
    question: z.string().min(1).max(500),
    options: z.array(z.string().min(1).max(100)).min(2),
    isMultiple: z.boolean().optional(),
    endsAt: z.string().datetime().optional(),
  }),
});

export const votePollSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
    pollId: z.string().cuid('Invalid poll ID'),
  }),
  body: z.object({
    optionIndex: z.number().int().min(0),
  }),
});

export const createEventSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
  }),
  body: z.object({
    title: z.string().min(1).max(200),
    description: z.string().max(1000).optional(),
    location: z.string().max(200).optional(),
    startTime: z.string().datetime(),
    endTime: z.string().datetime(),
    isAllDay: z.boolean().optional(),
  }),
});

export const updateEventSchema = z.object({
  params: z.object({
    groupId: z.string().cuid('Invalid group ID'),
    eventId: z.string().cuid('Invalid event ID'),
  }),
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().max(1000).optional(),
    location: z.string().max(200).optional(),
    startTime: z.string().datetime().optional(),
    endTime: z.string().datetime().optional(),
    isAllDay: z.boolean().optional(),
  }),
});