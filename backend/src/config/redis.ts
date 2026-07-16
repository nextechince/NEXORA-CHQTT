import Redis from 'ioredis';
import { env } from './env';

export const redis = new Redis({
  host: env.redisUrl.replace('redis://', '').split(':')[0] || 'localhost',
  port: parseInt(env.redisUrl.split(':')[2] || '6379', 10),
  password: env.redisPassword || undefined,
  retryStrategy: (times: number) => {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  maxRetriesPerRequest: 3,
});

redis.on('connect', () => {
  console.log('Redis connected successfully');
});

redis.on('error', (error) => {
  console.error('Redis connection error:', error);
});

export const redisClient = redis;