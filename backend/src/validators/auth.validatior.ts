import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
    username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores').optional(),
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
  }),
});

export const verifyOTPSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
    otp: z.string().length(6).regex(/^\d{6}$/, 'OTP must be 6 digits'),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
    otp: z.string().length(6).regex(/^\d{6}$/, 'OTP must be 6 digits'),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

export const resendOTPSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
  }),
});

export const forgotAccountSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
  }),
});

export const recoverAccountSchema = z.object({
  body: z.object({
    phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
    otp: z.string().length(6).regex(/^\d{6}$/, 'OTP must be 6 digits'),
    newUsername: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores').optional(),
  }),
});