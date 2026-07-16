export const PERMISSIONS = {
  // User permissions
  VIEW_USERS: 'view_users',
  MANAGE_USERS: 'manage_users',
  DELETE_USERS: 'delete_users',

  // Chat permissions
  CREATE_CHAT: 'create_chat',
  VIEW_CHAT: 'view_chat',
  DELETE_CHAT: 'delete_chat',

  // Group permissions
  CREATE_GROUP: 'create_group',
  MANAGE_GROUP: 'manage_group',
  DELETE_GROUP: 'delete_group',

  // Channel permissions
  CREATE_CHANNEL: 'create_channel',
  MANAGE_CHANNEL: 'manage_channel',
  DELETE_CHANNEL: 'delete_channel',

  // Admin permissions
  VIEW_ANALYTICS: 'view_analytics',
  MANAGE_REPORTS: 'manage_reports',
  BROADCAST: 'broadcast',
  BAN_USERS: 'ban_users',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: Object.values(PERMISSIONS),
  ADMIN: [
    PERMISSIONS.VIEW_USERS,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.VIEW_CHAT,
    PERMISSIONS.MANAGE_GROUP,
    PERMISSIONS.MANAGE_CHANNEL,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.MANAGE_REPORTS,
  ],
  MODERATOR: [
    PERMISSIONS.VIEW_USERS,
    PERMISSIONS.VIEW_CHAT,
    PERMISSIONS.MANAGE_GROUP,
    PERMISSIONS.MANAGE_REPORTS,
  ],
  MEMBER: [
    PERMISSIONS.CREATE_CHAT,
    PERMISSIONS.VIEW_CHAT,
    PERMISSIONS.CREATE_GROUP,
  ],
  SUBSCRIBER: [PERMISSIONS.VIEW_CHAT],
};