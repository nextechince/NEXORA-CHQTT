export const ERROR_MESSAGES = {
  // Auth errors
  UNAUTHORIZED: 'Unauthorized access',
  INVALID_CREDENTIALS: 'Invalid credentials',
  TOKEN_EXPIRED: 'Token has expired',
  TOKEN_INVALID: 'Invalid token',
  TOKEN_NOT_FOUND: 'Token not found',

  // User errors
  USER_NOT_FOUND: 'User not found',
  USER_ALREADY_EXISTS: 'User already exists',
  USER_INACTIVE: 'User account is inactive',
  USER_BLOCKED: 'User account is blocked',
  USERNAME_TAKEN: 'Username is already taken',
  PHONE_TAKEN: 'Phone number is already registered',

  // OTP errors
  OTP_INVALID: 'Invalid OTP',
  OTP_EXPIRED: 'OTP has expired',
  OTP_TOO_MANY_ATTEMPTS: 'Too many OTP attempts',

  // Chat errors
  CHAT_NOT_FOUND: 'Chat not found',
  CHAT_CREATE_FAILED: 'Failed to create chat',
  CHAT_DELETE_FAILED: 'Failed to delete chat',

  // Message errors
  MESSAGE_NOT_FOUND: 'Message not found',
  MESSAGE_SEND_FAILED: 'Failed to send message',
  MESSAGE_DELETE_FAILED: 'Failed to delete message',

  // Group errors
  GROUP_NOT_FOUND: 'Group not found',
  GROUP_CREATE_FAILED: 'Failed to create group',
  GROUP_UPDATE_FAILED: 'Failed to update group',
  GROUP_DELETE_FAILED: 'Failed to delete group',
  NOT_GROUP_MEMBER: 'User is not a member of this group',
  NOT_GROUP_ADMIN: 'User is not an admin of this group',

  // Channel errors
  CHANNEL_NOT_FOUND: 'Channel not found',
  CHANNEL_CREATE_FAILED: 'Failed to create channel',
  NOT_CHANNEL_SUBSCRIBER: 'User is not subscribed to this channel',

  // File errors
  FILE_UPLOAD_FAILED: 'Failed to upload file',
  FILE_TOO_LARGE: 'File size exceeds limit',
  FILE_TYPE_NOT_ALLOWED: 'File type not allowed',
  FILE_NOT_FOUND: 'File not found',

  // Database errors
  DB_ERROR: 'Database error',
  DB_CONNECTION_ERROR: 'Database connection error',
  DB_QUERY_ERROR: 'Database query error',

  // Validation errors
  VALIDATION_ERROR: 'Validation error',
  INVALID_INPUT: 'Invalid input data',

  // Server errors
  INTERNAL_SERVER_ERROR: 'Internal server error',
  SERVICE_UNAVAILABLE: 'Service temporarily unavailable',
} as const;

export type ErrorMessage = typeof ERROR_MESSAGES[keyof typeof ERROR_MESSAGES];