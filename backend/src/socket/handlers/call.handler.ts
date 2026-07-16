import { Server as SocketIOServer, Socket } from 'socket.io';
import { prisma } from '../../config/database';

export const handleCallEvents = (io: SocketIOServer, socket: Socket) => {
  // Initiate call
  socket.on('call:initiate', async (data: {
    chatId: string;
    type: 'VOICE' | 'VIDEO';
    participants: string[];
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const call = await prisma.call.create({
        data: {
          type: data.type,
          chatId: data.chatId,
          initiatorId: userId,
          status: 'INITIATED',
          startedAt: new Date(),
          participants: {
            create: [
              { userId },
              ...data.participants.map((participantId) => ({
                userId: participantId,
              })),
            ],
          },
        },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  displayName: true,
                  profilePhoto: true,
                },
              },
            },
          },
        },
      });

      // Notify all participants
      data.participants.forEach((participantId) => {
        io.to(`user:${participantId}`).emit('call:incoming', {
          callId: call.id,
          chatId: data.chatId,
          type: data.type,
          initiator: call.initiator,
          participants: call.participants,
        });
      });

      socket.emit('call:initiated', {
        callId: call.id,
        ...call,
      });
    } catch (error) {
      console.error('Error initiating call:', error);
      socket.emit('call:initiate:error', {
        error: 'Failed to initiate call',
      });
    }
  });

  // Answer call
  socket.on('call:answer', async (data: {
    callId: string;
    accepted: boolean;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const call = await prisma.call.findUnique({
        where: { id: data.callId },
        include: {
          participants: {
            include: {
              user: {
                select: {
                  id: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      if (!call) {
        return socket.emit('call:answer:error', {
          error: 'Call not found',
        });
      }

      if (data.accepted) {
        await prisma.call.update({
          where: { id: data.callId },
          data: {
            status: 'CONNECTED',
          },
        });

        // Update participant status
        await prisma.callParticipant.update({
          where: {
            callId_userId: {
              callId: data.callId,
              userId,
            },
          },
          data: {
            joinedAt: new Date(),
          },
        });

        // Notify all participants
        call.participants.forEach((participant) => {
          io.to(`user:${participant.userId}`).emit('call:answered', {
            callId: data.callId,
            answeredBy: userId,
            status: 'CONNECTED',
          });
        });
      } else {
        await prisma.call.update({
          where: { id: data.callId },
          data: {
            status: 'REJECTED',
            endedAt: new Date(),
          },
        });

        call.participants.forEach((participant) => {
          io.to(`user:${participant.userId}`).emit('call:rejected', {
            callId: data.callId,
            rejectedBy: userId,
          });
        });
      }
    } catch (error) {
      console.error('Error answering call:', error);
      socket.emit('call:answer:error', {
        error: 'Failed to answer call',
      });
    }
  });

  // End call
  socket.on('call:end', async (data: {
    callId: string;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      const call = await prisma.call.findUnique({
        where: { id: data.callId },
        include: {
          participants: true,
        },
      });

      if (!call) {
        return socket.emit('call:end:error', {
          error: 'Call not found',
        });
      }

      const duration = call.startedAt
        ? Math.floor((Date.now() - call.startedAt.getTime()) / 1000)
        : 0;

      await prisma.call.update({
        where: { id: data.callId },
        data: {
          status: 'ENDED',
          endedAt: new Date(),
          duration,
        },
      });

      // Notify all participants
      call.participants.forEach((participant) => {
        io.to(`user:${participant.userId}`).emit('call:ended', {
          callId: data.callId,
          endedBy: userId,
          duration,
        });
      });
    } catch (error) {
      console.error('Error ending call:', error);
      socket.emit('call:end:error', {
        error: 'Failed to end call',
      });
    }
  });

  // WebRTC signaling
  socket.on('call:signal', async (data: {
    callId: string;
    targetUserId: string;
    signal: any;
  }) => {
    const userId = socket.data.user?.id;
    if (!userId) return;

    try {
      io.to(`user:${data.targetUserId}`).emit('call:signal', {
        callId: data.callId,
        fromUserId: userId,
        signal: data.signal,
      });
    } catch (error) {
      console.error('Error sending signal:', error);
    }
  });
};