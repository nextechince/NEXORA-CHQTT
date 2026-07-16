import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

export const createRateLimiter = (options?: {
  windowMs?: number;
  max?: number;
  skipSuccessfulRequests?: boolean;
}) => {
  return rateLimit({
    windowMs: options?.windowMs || env.rateLimitWindow * 60 * 1000,
    max: options?.max || env.rateLimitMax,
    message: {
      error: 'Too many requests, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: options?.skipSuccessfulRequests || false,
  });
};

// Specific rate limiters
export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 requests per window
});

export const messageRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // 30 messages per minute
});

export const generalRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 60,
});