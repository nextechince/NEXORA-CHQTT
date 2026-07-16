import cors from 'cors';
import { env } from '../config/env';

export const corsMiddleware = cors({
  origin: env.corsOrigin.split(','),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],
  exposedHeaders: ['X-Total-Count', 'X-Page', 'X-Total-Pages'],
  maxAge: 86400, // 24 hours
});