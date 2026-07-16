import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { redis } from '../config/redis';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';
import { uploadFileToS3, deleteFileFromS3 } from '../config/aws';
import { generateFileName } from '../utils/helpers/file.helper';

export const getProfile = async (req: AuthenticatedRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: {
      id: true,
      phoneNumber: true,
      username: true,
      firstName: true,
      lastName: true,
      displayName: true,
      bio: true,
      profilePhoto: true,
      status: true,
      lastSeen: true,
      isVerified: true,
      isActive: true,
      isBlocked: true,
      twoFactorEnabled: true,
      createdAt: true,
      settings: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user,
  });
};

export const updateProfile = async (req: AuthenticatedRequest, res: Response) => {
  const { firstName, lastName, displayName } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      firstName,
      lastName,
      displayName: displayName || firstName,
    },
    select: {
      id: true,
      phoneNumber: true,
      username: true,
      firstName: true,
      lastName: true,
      displayName: true,
      bio: true,
      profilePhoto: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully',
    data: user,
  });
};

export const updateUsername = async (req: AuthenticatedRequest, res: Response) => {
  const { username } = req.body;

  // Check if username is taken
  const existingUser = await prisma.user.findUnique({
    where: { username },
  });

  if (existingUser && existingUser.id !== req.user.id) {
    throw new AppError('Username already taken', 409);
  }

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { username },
    select: {
      id: true,
      username: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Username updated successfully',
    data: user,
  });
};

export const updateBio = async (req: AuthenticatedRequest, res: Response) => {
  const { bio } = req.body;

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { bio },
    select: {
      id: true,
      bio: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Bio updated successfully',
    data: user,
  });
};

export const changeProfilePhoto = async (req: AuthenticatedRequest, res: Response) => {
  const file = req.file;

  if (!file) {
    throw new AppError('No file uploaded', 400);
  }

  // Upload to S3
  const fileName = generateFileName(file.originalname);
  const key = `profile-photos/${req.user.id}/${fileName}`;
  const url = await uploadFileToS3(file.buffer, key, file.mimetype);

  // Delete old profile photo if exists
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { profilePhoto: true },
  });

  if (user?.profilePhoto) {
    const oldKey = user.profilePhoto.split('.com/')[1];
    if (oldKey) {
      await deleteFileFromS3(oldKey).catch(console.error);
    }
  }

  // Update user
  const updatedUser = await prisma.user.update({
    where: { id: req.user.id },
    data: { profilePhoto: url },
    select: {
      id: true,
      profilePhoto: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Profile photo updated successfully',
    data: updatedUser,
  });
};

export const deleteProfilePhoto = async (req: AuthenticatedRequest, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { profilePhoto: true },
  });

  if (user?.profilePhoto) {
    const key = user.profilePhoto.split('.com/')[1];
    if (key) {
      await deleteFileFromS3(key).catch(console.error);
    }
  }

  await prisma.user.update({
    where: { id: req.user.id },
    data: { profilePhoto: null },
  });

  res.status(200).json({
    success: true,
    message: 'Profile photo deleted successfully',
  });
};

export const getUserById = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      username: true,
      displayName: true,
      bio: true,
      profilePhoto: true,
      status: true,
      lastSeen: true,
      isVerified: true,
    },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.status(200).json({
    success: true,
    data: user,
  });
};

export const searchUsers = async (req: AuthenticatedRequest, res: Response) => {
  const { query, limit = 20, offset = 0 } = req.query;

  if (!query || typeof query !== 'string') {
    throw new AppError('Search query is required', 400);
  }

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { username: { contains: query, mode: 'insensitive' } },
        { displayName: { contains: query, mode: 'insensitive' } },
        { firstName: { contains: query, mode: 'insensitive' } },
        { lastName: { contains: query, mode: 'insensitive' } },
      ],
      AND: [
        { isActive: true },
        { isBlocked: false },
        { id: { not: req.user.id } },
      ],
    },
    select: {
      id: true,
      username: true,
      displayName: true,
      profilePhoto: true,
      status: true,
      isVerified: true,
    },
    take: Number(limit),
    skip: Number(offset),
    orderBy: { displayName: 'asc' },
  });

  const total = await prisma.user.count({
    where: {
      OR: [
        { username: { contains: query, mode: 'insensitive' } },
        { displayName: { contains: query, mode: 'insensitive' } },
        { firstName: { contains: query, mode: 'insensitive' } },
        { lastName: { contains: query, mode: 'insensitive' } },
      ],
      AND: [
        { isActive: true },
        { isBlocked: false },
        { id: { not: req.user.id } },
      ],
    },
  });

  res.status(200).json({
    success: true,
    data: users,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getOnlineStatus = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;

  const status = await redis.get(`user:${userId}:status`);

  res.status(200).json({
    success: true,
    data: {
      userId,
      status: status || 'OFFLINE',
    },
  });
};

export const getBlockedUsers = async (req: AuthenticatedRequest, res: Response) => {
  const blocked = await prisma.block.findMany({
    where: { blockerId: req.user.id },
    include: {
      blocked: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
    },
  });

  res.status(200).json({
    success: true,
    data: blocked.map(b => b.blocked),
  });
};

export const blockUser = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.body;

  if (userId === req.user.id) {
    throw new AppError('Cannot block yourself', 400);
  }

  const userToBlock = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!userToBlock) {
    throw new AppError('User not found', 404);
  }

  await prisma.block.create({
    data: {
      blockerId: req.user.id,
      blockedId: userId,
    },
  });

  res.status(200).json({
    success: true,
    message: 'User blocked successfully',
  });
};

export const unblockUser = async (req: AuthenticatedRequest, res: Response) => {
  const { userId } = req.params;

  await prisma.block.deleteMany({
    where: {
      blockerId: req.user.id,
      blockedId: userId,
    },
  });

  res.status(200).json({
    success: true,
    message: 'User unblocked successfully',
  });
};

export const getPrivacySettings = async (req: AuthenticatedRequest, res: Response) => {
  const settings = await prisma.userSettings.findUnique({
    where: { userId: req.user.id },
    select: { privacy: true },
  });

  res.status(200).json({
    success: true,
    data: settings?.privacy || {},
  });
};

export const updatePrivacySettings = async (req: AuthenticatedRequest, res: Response) => {
  const { privacy } = req.body;

  const settings = await prisma.userSettings.upsert({
    where: { userId: req.user.id },
    update: { privacy },
    create: {
      userId: req.user.id,
      privacy,
    },
    select: { privacy: true },
  });

  res.status(200).json({
    success: true,
    message: 'Privacy settings updated successfully',
    data: settings,
  });
};

export const getActiveSessions = async (req: AuthenticatedRequest, res: Response) => {
  const sessions = await prisma.session.findMany({
    where: {
      userId: req.user.id,
      isValid: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.status(200).json({
    success: true,
    data: sessions,
  });
};

export const revokeSession = async (req: AuthenticatedRequest, res: Response) => {
  const { sessionId } = req.params;

  await prisma.session.update({
    where: { id: sessionId },
    data: { isValid: false },
  });

  res.status(200).json({
    success: true,
    message: 'Session revoked successfully',
  });
};

export const revokeAllSessions = async (req: AuthenticatedRequest, res: Response) => {
  await prisma.session.updateMany({
    where: { userId: req.user.id },
    data: { isValid: false },
  });

  res.status(200).json({
    success: true,
    message: 'All sessions revoked successfully',
  });
};