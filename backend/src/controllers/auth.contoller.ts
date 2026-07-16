import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { 
  generateOTP, 
  isOTPValid, 
  getOTPExpiry 
} from '../utils/helpers/otp.helper';
import { 
  generateTokens, 
  verifyRefreshToken 
} from '../utils/helpers/token.helper';
import { AppError } from '../middleware/error.middleware';
import { env } from '../config/env';

export const register = async (req: Request, res: Response) => {
  const { phoneNumber, username, firstName, lastName } = req.body;

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { phoneNumber },
        ...(username ? [{ username }] : []),
      ],
    },
  });

  if (existingUser) {
    if (existingUser.phoneNumber === phoneNumber) {
      throw new AppError('Phone number already registered', 409);
    }
    if (username && existingUser.username === username) {
      throw new AppError('Username already taken', 409);
    }
  }

  // Generate OTP
  const otp = generateOTP();
  const otpExpiry = getOTPExpiry();

  // Store OTP in Redis
  const otpKey = `otp:${phoneNumber}`;
  await redis.setex(otpKey, env.otpExpiry, JSON.stringify({
    otp,
    expiresAt: otpExpiry.toISOString(),
    attempts: 0,
  }));

  // Store user data temporarily
  const userDataKey = `user:register:${phoneNumber}`;
  await redis.setex(userDataKey, env.otpExpiry, JSON.stringify({
    phoneNumber,
    username,
    firstName,
    lastName,
  }));

  // TODO: Send OTP via SMS service
  console.log(`OTP for ${phoneNumber}: ${otp}`);

  res.status(200).json({
    success: true,
    message: 'OTP sent successfully',
    data: {
      phoneNumber,
      otpExpiry: otpExpiry.toISOString(),
    },
  });
};

export const verifyOTP = async (req: Request, res: Response) => {
  const { phoneNumber, otp } = req.body;

  // Get OTP from Redis
  const otpKey = `otp:${phoneNumber}`;
  const storedOTPData = await redis.get(otpKey);

  if (!storedOTPData) {
    throw new AppError('OTP expired or not found', 400);
  }

  const { otp: storedOTP, attempts } = JSON.parse(storedOTPData);

  // Check attempts
  if (attempts >= 3) {
    await redis.del(otpKey);
    throw new AppError('Too many attempts. Please request a new OTP', 400);
  }

  // Verify OTP
  if (!isOTPValid(otp, storedOTP)) {
    await redis.setex(otpKey, env.otpExpiry, JSON.stringify({
      otp: storedOTP,
      attempts: attempts + 1,
    }));
    throw new AppError('Invalid OTP', 400);
  }

  // Get user registration data
  const userDataKey = `user:register:${phoneNumber}`;
  const userData = await redis.get(userDataKey);
  
  if (!userData) {
    throw new AppError('Registration data not found', 400);
  }

  const userInfo = JSON.parse(userData);

  // Create user
  const user = await prisma.user.create({
    data: {
      phoneNumber: userInfo.phoneNumber,
      username: userInfo.username,
      firstName: userInfo.firstName,
      lastName: userInfo.lastName,
      displayName: userInfo.firstName || userInfo.username,
      isVerified: true,
    },
  });

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user.id, user.phoneNumber);

  // Store refresh token
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  });

  // Clean up Redis
  await redis.del(otpKey);
  await redis.del(userDataKey);

  res.status(200).json({
    success: true,
    message: 'User registered successfully',
    data: {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        username: user.username,
        displayName: user.displayName,
        profilePhoto: user.profilePhoto,
      },
    },
  });
};

export const login = async (req: Request, res: Response) => {
  const { phoneNumber, otp } = req.body;

  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { phoneNumber },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  if (!user.isActive) {
    throw new AppError('User account is inactive', 403);
  }

  if (user.isBlocked) {
    throw new AppError('User account is blocked', 403);
  }

  // Verify OTP
  const otpKey = `otp:${phoneNumber}`;
  const storedOTPData = await redis.get(otpKey);

  if (!storedOTPData) {
    throw new AppError('OTP expired or not found. Please request a new OTP', 400);
  }

  const { otp: storedOTP, attempts } = JSON.parse(storedOTPData);

  if (attempts >= 3) {
    await redis.del(otpKey);
    throw new AppError('Too many attempts. Please request a new OTP', 400);
  }

  if (!isOTPValid(otp, storedOTP)) {
    await redis.setex(otpKey, env.otpExpiry, JSON.stringify({
      otp: storedOTP,
      attempts: attempts + 1,
    }));
    throw new AppError('Invalid OTP', 400);
  }

  // Generate tokens
  const { accessToken, refreshToken } = generateTokens(user.id, user.phoneNumber);

  // Store refresh token
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      userAgent: req.headers['user-agent'],
      ipAddress: req.ip,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  // Update user status
  await prisma.user.update({
    where: { id: user.id },
    data: { lastSeen: new Date() },
  });

  // Clean up Redis
  await redis.del(otpKey);

  res.status(200).json({
    success: true,
    message: 'Login successful',
    data: {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        username: user.username,
        displayName: user.displayName,
        profilePhoto: user.profilePhoto,
        bio: user.bio,
        isVerified: user.isVerified,
      },
    },
  });
};

export const refreshToken = async (req: Request, res: Response) => {
  const { refreshToken } = req.body;

  // Verify refresh token
  try {
    const decoded = verifyRefreshToken(refreshToken) as { userId: string };

    // Check if session exists
    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || !session.isValid) {
      throw new AppError('Invalid refresh token', 401);
    }

    if (session.expiresAt < new Date()) {
      throw new AppError('Refresh token expired', 401);
    }

    // Generate new tokens
    const { accessToken, refreshToken: newRefreshToken } = generateTokens(
      session.user.id,
      session.user.phoneNumber
    );

    // Update session
    await prisma.session.update({
      where: { id: session.id },
      data: {
        refreshToken: newRefreshToken,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    res.status(200).json({
      success: true,
      data: {
        accessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (error) {
    throw new AppError('Invalid refresh token', 401);
  }
};

export const logout = async (req: Request, res: Response) => {
  const refreshToken = req.body.refreshToken;

  if (refreshToken) {
    await prisma.session.updateMany({
      where: { refreshToken },
      data: { isValid: false },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export const resendOTP = async (req: Request, res: Response) => {
  const { phoneNumber } = req.body;

  // Check if user exists
  const user = await prisma.user.findUnique({
    where: { phoneNumber },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Generate new OTP
  const otp = generateOTP();
  const otpExpiry = getOTPExpiry();

  // Store OTP in Redis
  const otpKey = `otp:${phoneNumber}`;
  await redis.setex(otpKey, env.otpExpiry, JSON.stringify({
    otp,
    expiresAt: otpExpiry.toISOString(),
    attempts: 0,
  }));

  // TODO: Send OTP via SMS service
  console.log(`New OTP for ${phoneNumber}: ${otp}`);

  res.status(200).json({
    success: true,
    message: 'OTP resent successfully',
    data: {
      phoneNumber,
      otpExpiry: otpExpiry.toISOString(),
    },
  });
};

export const forgotAccount = async (req: Request, res: Response) => {
  const { phoneNumber } = req.body;

  const user = await prisma.user.findUnique({
    where: { phoneNumber },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  // Generate recovery OTP
  const otp = generateOTP();
  const otpExpiry = getOTPExpiry();

  const recoveryKey = `recovery:${phoneNumber}`;
  await redis.setex(recoveryKey, env.otpExpiry, JSON.stringify({
    otp,
    userId: user.id,
    expiresAt: otpExpiry.toISOString(),
    attempts: 0,
  }));

  // TODO: Send recovery OTP via SMS
  console.log(`Recovery OTP for ${phoneNumber}: ${otp}`);

  res.status(200).json({
    success: true,
    message: 'Recovery OTP sent successfully',
    data: {
      phoneNumber,
      otpExpiry: otpExpiry.toISOString(),
    },
  });
};

export const recoverAccount = async (req: Request, res: Response) => {
  const { phoneNumber, otp, newUsername, newPassword } = req.body;

  // Verify recovery OTP
  const recoveryKey = `recovery:${phoneNumber}`;
  const storedData = await redis.get(recoveryKey);

  if (!storedData) {
    throw new AppError('Recovery OTP expired or not found', 400);
  }

  const { otp: storedOTP, userId, attempts } = JSON.parse(storedData);

  if (attempts >= 3) {
    await redis.del(recoveryKey);
    throw new AppError('Too many attempts. Please request a new OTP', 400);
  }

  if (!isOTPValid(otp, storedOTP)) {
    await redis.setex(recoveryKey, env.otpExpiry, JSON.stringify({
      otp: storedOTP,
      userId,
      attempts: attempts + 1,
    }));
    throw new AppError('Invalid OTP', 400);
  }

  // Update user
  const updateData: any = {};
  if (newUsername) {
    // Check if username is taken
    const existingUser = await prisma.user.findUnique({
      where: { username: newUsername },
    });
    if (existingUser && existingUser.id !== userId) {
      throw new AppError('Username already taken', 409);
    }
    updateData.username = newUsername;
  }

  await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  // Clean up
  await redis.del(recoveryKey);

  res.status(200).json({
    success: true,
    message: 'Account recovered successfully',
  });
};