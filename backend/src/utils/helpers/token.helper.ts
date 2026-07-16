import jwt from 'jsonwebtoken';
import { env } from '../../config/env';

export const generateTokens = (userId: string, phoneNumber: string) => {
  const accessToken = jwt.sign(
    { userId, phoneNumber },
    env.jwtSecret,
    { expiresIn: env.jwtExpiry } as jwt.SignOptions
  );

  const refreshToken = jwt.sign(
    { userId, phoneNumber },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiry } as jwt.SignOptions
  );

  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, env.jwtSecret);
};

export const verifyRefreshToken = (token: string) => {
  return jwt.verify(token, env.jwtRefreshSecret);
};