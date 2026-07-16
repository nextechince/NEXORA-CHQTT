import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';
import { uploadFileToS3, deleteFileFromS3 } from '../config/aws';
import { generateFileName, getFileType } from '../utils/helpers/file.helper';
import sharp from 'sharp';

export const uploadMedia = async (req: AuthenticatedRequest, res: Response) => {
  const files = (req as any).files || [];
  const { chatId } = req.body;

  if (!files || files.length === 0) {
    throw new AppError('No files uploaded', 400);
  }

  // Check if user is participant in chat
  if (chatId) {
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        chatId_userId: {
          chatId,
          userId: req.user.id,
        },
      },
    });

    if (!participant) {
      throw new AppError('You are not a participant in this chat', 403);
    }
  }

  const uploadedMedia = [];

  for (const file of files) {
    // Upload to S3
    const fileName = generateFileName(file.originalname);
    const key = `media/${chatId || 'temp'}/${req.user.id}/${fileName}`;
    const url = await uploadFileToS3(file.buffer, key, file.mimetype);

    // Generate thumbnail for images
    let thumbnailUrl = null;
    if (file.mimetype.startsWith('image/')) {
      try {
        const thumbnailBuffer = await sharp(file.buffer)
          .resize(200, 200, { fit: 'cover' })
          .jpeg({ quality: 80 })
          .toBuffer();
        
        const thumbnailKey = `thumbnails/${chatId || 'temp'}/${req.user.id}/${fileName}.jpg`;
        thumbnailUrl = await uploadFileToS3(thumbnailBuffer, thumbnailKey, 'image/jpeg');
      } catch (error) {
        console.error('Error generating thumbnail:', error);
      }
    }

    // Get file info
    const metadata = await sharp(file.buffer).metadata().catch(() => ({}));

    const mediaData = {
      type: getFileType(file.mimetype),
      url,
      thumbnailUrl,
      fileName: file.originalname,
      fileSize: file.size,
      mimeType: file.mimetype,
      width: metadata.width || null,
      height: metadata.height || null,
      duration: null, // Could extract from video/audio files
    };

    if (chatId) {
      // Create message with media
      const message = await prisma.message.create({
        data: {
          chatId,
          senderId: req.user.id,
          type: mediaData.type.toUpperCase() as any,
          content: '',
          media: {
            create: mediaData,
          },
        },
        include: {
          media: true,
        },
      });

      // Update chat's last message
      await prisma.chat.update({
        where: { id: chatId },
        data: {
          lastMessageId: message.id,
          lastMessageAt: new Date(),
        },
      });

      uploadedMedia.push({
        messageId: message.id,
        media: message.media,
      });
    } else {
      // Just upload media without associating with a chat
      uploadedMedia.push(mediaData);
    }
  }

  res.status(201).json({
    success: true,
    message: 'Media uploaded successfully',
    data: uploadedMedia,
  });
};

export const getMediaById = async (req: AuthenticatedRequest, res: Response) => {
  const { mediaId } = req.params;

  const media = await prisma.media.findUnique({
    where: { id: mediaId },
    include: {
      message: {
        include: {
          chat: {
            include: {
              participants: {
                where: {
                  userId: req.user.id,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!media) {
    throw new AppError('Media not found', 404);
  }

  // Check if user has access to this media
  if (media.message && media.message.chat.participants.length === 0) {
    throw new AppError('You do not have access to this media', 403);
  }

  res.status(200).json({
    success: true,
    data: media,
  });
};

export const deleteMedia = async (req: AuthenticatedRequest, res: Response) => {
  const { mediaId } = req.params;

  const media = await prisma.media.findUnique({
    where: { id: mediaId },
    include: {
      message: {
        include: {
          chat: {
            include: {
              participants: {
                where: {
                  userId: req.user.id,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!media) {
    throw new AppError('Media not found', 404);
  }

  // Check if user has permission to delete
  const isSender = media.message?.senderId === req.user.id;
  const isAdmin = media.message?.chat.participants.some(
    p => p.role === 'OWNER' || p.role === 'ADMIN'
  );

  if (!isSender && !isAdmin) {
    throw new AppError('You do not have permission to delete this media', 403);
  }

  // Delete from S3
  const urlParts = media.url.split('/');
  const key = urlParts.slice(3).join('/');
  await deleteFileFromS3(key).catch(console.error);

  if (media.thumbnailUrl) {
    const thumbParts = media.thumbnailUrl.split('/');
    const thumbKey = thumbParts.slice(3).join('/');
    await deleteFileFromS3(thumbKey).catch(console.error);
  }

  await prisma.media.delete({
    where: { id: mediaId },
  });

  res.status(200).json({
    success: true,
    message: 'Media deleted successfully',
  });
};

export const getChatMedia = async (req: AuthenticatedRequest, res: Response) => {
  const { chatId } = req.params;
  const { type, limit = 50, offset = 0 } = req.query;

  const participant = await prisma.chatParticipant.findUnique({
    where: {
      chatId_userId: {
        chatId,
        userId: req.user.id,
      },
    },
  });

  if (!participant) {
    throw new AppError('You are not a participant in this chat', 403);
  }

  const where: any = {
    message: {
      chatId,
      isDeleted: false,
    },
  };

  if (type) {
    where.type = type as string;
  }

  const media = await prisma.media.findMany({
    where,
    include: {
      message: {
        include: {
          sender: {
            select: {
              id: true,
              username: true,
              displayName: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.media.count({ where });

  res.status(200).json({
    success: true,
    data: media,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getMediaInfo = async (req: AuthenticatedRequest, res: Response) => {
  const { mediaId } = req.params;

  const media = await prisma.media.findUnique({
    where: { id: mediaId },
    include: {
      message: {
        select: {
          id: true,
          chatId: true,
          senderId: true,
          sentAt: true,
        },
      },
    },
  });

  if (!media) {
    throw new AppError('Media not found', 404);
  }

  // Check access
  if (media.message) {
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        chatId_userId: {
          chatId: media.message.chatId,
          userId: req.user.id,
        },
      },
    });

    if (!participant) {
      throw new AppError('You do not have access to this media', 403);
    }
  }

  res.status(200).json({
    success: true,
    data: {
      id: media.id,
      type: media.type,
      url: media.url,
      thumbnailUrl: media.thumbnailUrl,
      fileName: media.fileName,
      fileSize: media.fileSize,
      mimeType: media.mimeType,
      width: media.width,
      height: media.height,
      duration: media.duration,
      createdAt: media.createdAt,
    },
  });
};

export const getDownloadUrl = async (req: AuthenticatedRequest, res: Response) => {
  const { mediaId } = req.params;

  const media = await prisma.media.findUnique({
    where: { id: mediaId },
    include: {
      message: {
        select: {
          chatId: true,
        },
      },
    },
  });

  if (!media) {
    throw new AppError('Media not found', 404);
  }

  // Check access
  if (media.message) {
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        chatId_userId: {
          chatId: media.message.chatId,
          userId: req.user.id,
        },
      },
    });

    if (!participant) {
      throw new AppError('You do not have access to this media', 403);
    }
  }

  // Generate presigned URL or return direct URL
  res.status(200).json({
    success: true,
    data: {
      url: media.url,
      fileName: media.fileName,
    },
  });
};

export const compressImage = async (req: AuthenticatedRequest, res: Response) => {
  const { mediaId } = req.params;
  const { quality = 80 } = req.body;

  const media = await prisma.media.findUnique({
    where: { id: mediaId },
  });

  if (!media) {
    throw new AppError('Media not found', 404);
  }

  if (!media.mimeType.startsWith('image/')) {
    throw new AppError('Only images can be compressed', 400);
  }

  // Download image from S3
  const urlParts = media.url.split('/');
  const key = urlParts.slice(3).join('/');
  
  // Use sharp to compress
  // This would require downloading the image first
  // For production, implement proper image processing

  res.status(200).json({
    success: true,
    message: 'Image compression not implemented in this version',
    data: media,
  });
};