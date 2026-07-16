import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';
import { supabase } from '../config/supabase';
import { env } from '../config/env';

export const getNotifications = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0, unreadOnly = false } = req.query;

  const where: any = {
    userId: req.user.id,
  };

  if (unreadOnly === 'true') {
    where.isRead = false;
  }

  const notifications = await prisma.notification.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.notification.count({ where });

  res.status(200).json({
    success: true,
    data: notifications,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getNotificationById = async (req: AuthenticatedRequest, res: Response) => {
  const { notificationId } = req.params;

  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.userId !== req.user.id) {
    throw new AppError('You do not have access to this notification', 403);
  }

  res.status(200).json({
    success: true,
    data: notification,
  });
};

export const markAsRead = async (req: AuthenticatedRequest, res: Response) => {
  const { notificationId } = req.params;

  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.userId !== req.user.id) {
    throw new AppError('You do not have access to this notification', 403);
  }

  await prisma.notification.update({
    where: { id: notificationId },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  res.status(200).json({
    success: true,
    message: 'Notification marked as read',
  });
};

export const markAllAsRead = async (req: AuthenticatedRequest, res: Response) => {
  await prisma.notification.updateMany({
    where: {
      userId: req.user.id,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read',
  });
};

export const deleteNotification = async (req: AuthenticatedRequest, res: Response) => {
  const { notificationId } = req.params;

  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  if (notification.userId !== req.user.id) {
    throw new AppError('You do not have access to this notification', 403);
  }

  await prisma.notification.delete({
    where: { id: notificationId },
  });

  res.status(200).json({
    success: true,
    message: 'Notification deleted successfully',
  });
};

export const clearAllNotifications = async (req: AuthenticatedRequest, res: Response) => {
  await prisma.notification.deleteMany({
    where: {
      userId: req.user.id,
    },
  });

  res.status(200).json({
    success: true,
    message: 'All notifications cleared',
  });
};

export const getUnreadCount = async (req: AuthenticatedRequest, res: Response) => {
  const count = await prisma.notification.count({
    where: {
      userId: req.user.id,
      isRead: false,
    },
  });

  res.status(200).json({
    success: true,
    data: { count },
  });
};

// Device management using Supabase instead of Firebase
export const registerDevice = async (req: AuthenticatedRequest, res: Response) => {
  const { deviceName, deviceType, pushToken } = req.body;

  const device = await prisma.device.create({
    data: {
      userId: req.user.id,
      deviceName,
      deviceType,
      pushToken,
      isActive: true,
      lastActive: new Date(),
    },
  });

  res.status(201).json({
    success: true,
    message: 'Device registered successfully',
    data: device,
  });
};

export const unregisterDevice = async (req: AuthenticatedRequest, res: Response) => {
  const { deviceId } = req.params;

  const device = await prisma.device.findUnique({
    where: { id: deviceId },
  });

  if (!device) {
    throw new AppError('Device not found', 404);
  }

  if (device.userId !== req.user.id) {
    throw new AppError('You do not have access to this device', 403);
  }

  await prisma.device.update({
    where: { id: deviceId },
    data: { isActive: false },
  });

  res.status(200).json({
    success: true,
    message: 'Device unregistered successfully',
  });
};

export const getNotificationPreferences = async (req: AuthenticatedRequest, res: Response) => {
  const settings = await prisma.userSettings.findUnique({
    where: { userId: req.user.id },
    select: { notifications: true },
  });

  res.status(200).json({
    success: true,
    data: settings?.notifications || {},
  });
};

export const updateNotificationPreferences = async (req: AuthenticatedRequest, res: Response) => {
  const { preferences } = req.body;

  const settings = await prisma.userSettings.upsert({
    where: { userId: req.user.id },
    update: { notifications: preferences },
    create: {
      userId: req.user.id,
      notifications: preferences,
    },
    select: { notifications: true },
  });

  res.status(200).json({
    success: true,
    message: 'Notification preferences updated',
    data: settings,
  });
};

// Send notification using Supabase (via database + optional webhook)
export const sendTestNotification = async (req: AuthenticatedRequest, res: Response) => {
  const { title = 'Test Notification', body = 'This is a test notification' } = req.body;

  // Create notification in database
  await prisma.notification.create({
    data: {
      userId: req.user.id,
      type: 'SYSTEM',
      title,
      body,
      data: { test: true },
    },
  });

  res.status(200).json({
    success: true,
    message: 'Test notification sent successfully',
    data: {
      devicesSent: 0,
    },
  });
};
