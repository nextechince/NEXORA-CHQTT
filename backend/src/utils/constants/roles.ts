export const ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MODERATOR: 'MODERATOR',
  MEMBER: 'MEMBER',
  SUBSCRIBER: 'SUBSCRIBER',
} as const;

export type Role = typeof ROLES[keyof typeof ROLES];

export const ROLE_HIERARCHY = {
  OWNER: 4,
  ADMIN: 3,
  MODERATOR: 2,
  MEMBER: 1,
  SUBSCRIBER: 0,
} as const;

export const isHigherOrEqualRole = (
  role1: Role,
  role2: Role
): boolean => {
  return ROLE_HIERARCHY[role1] >= ROLE_HIERARCHY[role2];
};