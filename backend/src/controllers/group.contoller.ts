import { Request, Response } from 'express';
import { prisma } from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { AuthenticatedRequest } from '../utils/types/api.types';
import { v4 as uuidv4 } from 'uuid';

export const getGroups = async (req: AuthenticatedRequest, res: Response) => {
  const { limit = 50, offset = 0 } = req.query;

  const groups = await prisma.group.findMany({
    where: {
      members: {
        some: {
          userId: req.user.id,
        },
      },
    },
    include: {
      members: {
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
      chat: {
        select: {
          id: true,
          lastMessage: {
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
      },
    },
    orderBy: { updatedAt: 'desc' },
    take: Number(limit),
    skip: Number(offset),
  });

  const total = await prisma.group.count({
    where: {
      members: {
        some: {
          userId: req.user.id,
        },
      },
    },
  });

  res.status(200).json({
    success: true,
    data: groups,
    pagination: {
      total,
      limit: Number(limit),
      offset: Number(offset),
    },
  });
};

export const getGroupById = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              profilePhoto: true,
              status: true,
              lastSeen: true,
            },
          },
        },
      },
      chat: {
        select: {
          id: true,
          lastMessage: {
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
          messages: {
            orderBy: { sentAt: 'desc' },
            take: 1,
          },
        },
      },
      polls: {
        where: {
          endsAt: {
            gt: new Date(),
          },
        },
      },
      events: {
        where: {
          startTime: {
            gt: new Date(),
          },
        },
        orderBy: { startTime: 'asc' },
        take: 5,
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  // Check if user is member
  const isMember = group.members.some(m => m.userId === req.user.id);
  if (!isMember && !group.isPublic) {
    throw new AppError('You are not a member of this group', 403);
  }

  res.status(200).json({
    success: true,
    data: group,
  });
};

export const createGroup = async (req: AuthenticatedRequest, res: Response) => {
  const { name, description, avatar, memberIds, isPublic = false } = req.body;

  if (!memberIds || memberIds.length === 0) {
    throw new AppError('At least one member is required', 400);
  }

  // Check if all members exist
  const members = await prisma.user.findMany({
    where: {
      id: { in: [req.user.id, ...memberIds] },
      isActive: true,
      isBlocked: false,
    },
  });

  if (members.length !== memberIds.length + 1) {
    throw new AppError('Some users not found or inactive', 404);
  }

  // Create group chat
  const group = await prisma.group.create({
    data: {
      name,
      description,
      avatar,
      isPublic,
      chat: {
        create: {
          type: 'GROUP',
          name,
          avatar,
          participants: {
            create: [
              { userId: req.user.id, role: 'OWNER' },
              ...memberIds.map((id: string) => ({ userId: id, role: 'MEMBER' })),
            ],
          },
        },
      },
      members: {
        create: [
          { userId: req.user.id, role: 'OWNER' },
          ...memberIds.map((id: string) => ({ userId: id, role: 'MEMBER' })),
        ],
      },
    },
    include: {
      members: {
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
      chat: {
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
      },
    },
  });

  // Generate join link
  await regenerateGroupLink(req, res, { groupId: group.id });

  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: group,
  });
};

export const updateGroup = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { name, description, avatar, isPublic } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to update this group', 403);
  }

  const updatedGroup = await prisma.group.update({
    where: { id: groupId },
    data: {
      name,
      description,
      avatar,
      isPublic,
      chat: {
        update: {
          name,
          avatar,
        },
      },
    },
    include: {
      members: {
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

  res.status(200).json({
    success: true,
    message: 'Group updated successfully',
    data: updatedGroup,
  });
};

export const deleteGroup = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || member.role !== 'OWNER') {
    throw new AppError('Only the group owner can delete the group', 403);
  }

  await prisma.group.delete({
    where: { id: groupId },
  });

  res.status(200).json({
    success: true,
    message: 'Group deleted successfully',
  });
};

export const getGroupMembers = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const members = await prisma.groupParticipant.findMany({
    where: { groupId },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
          status: true,
          lastSeen: true,
        },
      },
    },
    orderBy: [
      { role: 'asc' },
      { user: { displayName: 'asc' } },
    ],
  });

  res.status(200).json({
    success: true,
    data: members,
  });
};

export const addGroupMembers = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { userIds } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to add members', 403);
  }

  // Check if users exist
  const users = await prisma.user.findMany({
    where: {
      id: { in: userIds },
      isActive: true,
      isBlocked: false,
    },
  });

  if (users.length !== userIds.length) {
    throw new AppError('Some users not found or inactive', 404);
  }

  // Add members
  const addedMembers = await Promise.all(
    userIds.map(async (userId: string) => {
      return prisma.groupParticipant.create({
        data: {
          groupId,
          userId,
          role: 'MEMBER',
        },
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
      });
    })
  );

  // Also add to chat participants
  await Promise.all(
    userIds.map(async (userId: string) => {
      return prisma.chatParticipant.create({
        data: {
          chatId: group.chatId,
          userId,
        },
      });
    })
  );

  res.status(200).json({
    success: true,
    message: 'Members added successfully',
    data: addedMembers,
  });
};

export const removeGroupMember = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, userId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to remove members', 403);
  }

  // Check if target user is owner
  const targetMember = await prisma.groupParticipant.findUnique({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
  });

  if (!targetMember) {
    throw new AppError('User is not a member of this group', 404);
  }

  if (targetMember.role === 'OWNER') {
    throw new AppError('Cannot remove the group owner', 403);
  }

  await prisma.groupParticipant.delete({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
  });

  // Also remove from chat participants
  await prisma.chatParticipant.deleteMany({
    where: {
      chatId: group.chatId,
      userId,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
  });
};

export const updateMemberRole = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, userId } = req.params;
  const { role } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || member.role !== 'OWNER') {
    throw new AppError('Only the group owner can update roles', 403);
  }

  const targetMember = await prisma.groupParticipant.findUnique({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
  });

  if (!targetMember) {
    throw new AppError('User is not a member of this group', 404);
  }

  if (targetMember.role === 'OWNER') {
    throw new AppError('Cannot change the group owner role', 403);
  }

  await prisma.groupParticipant.update({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
    data: { role },
  });

  // Also update chat participant role
  await prisma.chatParticipant.update({
    where: {
      chatId_userId: {
        chatId: group.chatId,
        userId,
      },
    },
    data: { role: role as any },
  });

  res.status(200).json({
    success: true,
    message: 'Member role updated successfully',
  });
};

export const getGroupInvites = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const invites = await prisma.groupInvitation.findMany({
    where: {
      groupId,
      status: 'PENDING',
    },
    include: {
      inviter: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      invitee: {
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
    data: invites,
  });
};

export const sendGroupInvite = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { userId } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member) {
    throw new AppError('You are not a member of this group', 403);
  }

  // Check if user is already a member
  const existingMember = await prisma.groupParticipant.findUnique({
    where: {
      groupId_userId: {
        groupId,
        userId,
      },
    },
  });

  if (existingMember) {
    throw new AppError('User is already a member of this group', 400);
  }

  // Check if invite already exists
  const existingInvite = await prisma.groupInvitation.findUnique({
    where: {
      groupId_inviteeId: {
        groupId,
        inviteeId: userId,
      },
    },
  });

  if (existingInvite) {
    throw new AppError('Invite already sent to this user', 400);
  }

  const invite = await prisma.groupInvitation.create({
    data: {
      groupId,
      inviterId: req.user.id,
      inviteeId: userId,
    },
    include: {
      inviter: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
      invitee: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Invite sent successfully',
    data: invite,
  });
};

export const acceptGroupInvite = async (req: AuthenticatedRequest, res: Response) => {
  const { inviteId } = req.params;

  const invite = await prisma.groupInvitation.findUnique({
    where: { id: inviteId },
    include: {
      group: {
        include: {
          chat: true,
        },
      },
    },
  });

  if (!invite) {
    throw new AppError('Invite not found', 404);
  }

  if (invite.inviteeId !== req.user.id) {
    throw new AppError('This invite is not for you', 403);
  }

  if (invite.status !== 'PENDING') {
    throw new AppError('This invite has already been processed', 400);
  }

  // Update invite status
  await prisma.groupInvitation.update({
    where: { id: inviteId },
    data: { status: 'ACCEPTED' },
  });

  // Add user to group
  await prisma.groupParticipant.create({
    data: {
      groupId: invite.groupId,
      userId: req.user.id,
      role: 'MEMBER',
    },
  });

  // Add user to chat
  await prisma.chatParticipant.create({
    data: {
      chatId: invite.group.chatId,
      userId: req.user.id,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Invite accepted successfully',
  });
};

export const declineGroupInvite = async (req: AuthenticatedRequest, res: Response) => {
  const { inviteId } = req.params;

  const invite = await prisma.groupInvitation.findUnique({
    where: { id: inviteId },
  });

  if (!invite) {
    throw new AppError('Invite not found', 404);
  }

  if (invite.inviteeId !== req.user.id) {
    throw new AppError('This invite is not for you', 403);
  }

  if (invite.status !== 'PENDING') {
    throw new AppError('This invite has already been processed', 400);
  }

  await prisma.groupInvitation.update({
    where: { id: inviteId },
    data: { status: 'DECLINED' },
  });

  res.status(200).json({
    success: true,
    message: 'Invite declined successfully',
  });
};

export const getJoinRequests = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to view join requests', 403);
  }

  const requests = await prisma.groupJoinRequest.findMany({
    where: {
      groupId,
      status: 'PENDING',
    },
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
  });

  res.status(200).json({
    success: true,
    data: requests,
  });
};

export const createJoinRequest = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { message } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      chat: true,
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  if (!group.isPublic) {
    throw new AppError('This group is private', 403);
  }

  // Check if already a member
  const existingMember = await prisma.groupParticipant.findUnique({
    where: {
      groupId_userId: {
        groupId,
        userId: req.user.id,
      },
    },
  });

  if (existingMember) {
    throw new AppError('You are already a member of this group', 400);
  }

  // Check if request already exists
  const existingRequest = await prisma.groupJoinRequest.findUnique({
    where: {
      groupId_userId: {
        groupId,
        userId: req.user.id,
      },
    },
  });

  if (existingRequest && existingRequest.status === 'PENDING') {
    throw new AppError('You already have a pending request', 400);
  }

  const request = await prisma.groupJoinRequest.create({
    data: {
      groupId,
      userId: req.user.id,
      message,
    },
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
  });

  res.status(201).json({
    success: true,
    message: 'Join request sent successfully',
    data: request,
  });
};

export const approveJoinRequest = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, requestId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
      chat: true,
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to approve join requests', 403);
  }

  const request = await prisma.groupJoinRequest.findUnique({
    where: { id: requestId },
  });

  if (!request || request.groupId !== groupId) {
    throw new AppError('Join request not found', 404);
  }

  if (request.status !== 'PENDING') {
    throw new AppError('This request has already been processed', 400);
  }

  // Update request status
  await prisma.groupJoinRequest.update({
    where: { id: requestId },
    data: { status: 'APPROVED' },
  });

  // Add user to group
  await prisma.groupParticipant.create({
    data: {
      groupId,
      userId: request.userId,
      role: 'MEMBER',
    },
  });

  // Add user to chat
  await prisma.chatParticipant.create({
    data: {
      chatId: group.chatId,
      userId: request.userId,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Join request approved successfully',
  });
};

export const rejectJoinRequest = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, requestId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to reject join requests', 403);
  }

  const request = await prisma.groupJoinRequest.findUnique({
    where: { id: requestId },
  });

  if (!request || request.groupId !== groupId) {
    throw new AppError('Join request not found', 404);
  }

  if (request.status !== 'PENDING') {
    throw new AppError('This request has already been processed', 400);
  }

  await prisma.groupJoinRequest.update({
    where: { id: requestId },
    data: { status: 'REJECTED' },
  });

  res.status(200).json({
    success: true,
    message: 'Join request rejected successfully',
  });
};

export const getGroupLink = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    select: {
      id: true,
      joinLink: true,
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  res.status(200).json({
    success: true,
    data: {
      link: group.joinLink,
    },
  });
};

export const regenerateGroupLink = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member || (member.role !== 'OWNER' && member.role !== 'ADMIN')) {
    throw new AppError('You do not have permission to regenerate the join link', 403);
  }

  const newLink = uuidv4();

  const updatedGroup = await prisma.group.update({
    where: { id: groupId },
    data: { joinLink: newLink },
    select: {
      id: true,
      joinLink: true,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Join link regenerated successfully',
    data: {
      link: updatedGroup.joinLink,
    },
  });
};

export const createPoll = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { question, options, isMultiple = false, endsAt } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member) {
    throw new AppError('You are not a member of this group', 403);
  }

  if (!options || options.length < 2) {
    throw new AppError('At least 2 options are required', 400);
  }

  const poll = await prisma.poll.create({
    data: {
      groupId,
      creatorId: req.user.id,
      question,
      options,
      isMultiple,
      endsAt: endsAt ? new Date(endsAt) : null,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Poll created successfully',
    data: poll,
  });
};

export const votePoll = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, pollId } = req.params;
  const { optionIndex } = req.body;

  const poll = await prisma.poll.findUnique({
    where: { id: pollId },
  });

  if (!poll || poll.groupId !== groupId) {
    throw new AppError('Poll not found', 404);
  }

  if (poll.endsAt && poll.endsAt < new Date()) {
    throw new AppError('This poll has ended', 400);
  }

  // Check if user already voted
  const existingVote = await prisma.pollVote.findUnique({
    where: {
      pollId_userId: {
        pollId,
        userId: req.user.id,
      },
    },
  });

  if (existingVote) {
    if (!poll.isMultiple) {
      throw new AppError('You have already voted in this poll', 400);
    }
    // Update vote for multiple choice
    await prisma.pollVote.update({
      where: { id: existingVote.id },
      data: { optionIndex },
    });
  } else {
    // Create new vote
    await prisma.pollVote.create({
      data: {
        pollId,
        userId: req.user.id,
        optionIndex,
      },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Vote recorded successfully',
  });
};

export const getPolls = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;

  const polls = await prisma.poll.findMany({
    where: { groupId },
    include: {
      votes: {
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
      creator: {
        select: {
          id: true,
          username: true,
          displayName: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.status(200).json({
    success: true,
    data: polls,
  });
};

export const createEvent = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { title, description, location, startTime, endTime, isAllDay = false } = req.body;

  const group = await prisma.group.findUnique({
    where: { id: groupId },
    include: {
      members: {
        where: {
          userId: req.user.id,
        },
      },
    },
  });

  if (!group) {
    throw new AppError('Group not found', 404);
  }

  const member = group.members[0];
  if (!member) {
    throw new AppError('You are not a member of this group', 403);
  }

  const event = await prisma.event.create({
    data: {
      groupId,
      creatorId: req.user.id,
      title,
      description,
      location,
      startTime: new Date(startTime),
      endTime: new Date(endTime),
      isAllDay,
    },
  });

  res.status(201).json({
    success: true,
    message: 'Event created successfully',
    data: event,
  });
};

export const updateEvent = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, eventId } = req.params;
  const { title, description, location, startTime, endTime, isAllDay } = req.body;

  const event = await prisma.event.findUnique({
    where: { id: eventId },
  });

  if (!event || event.groupId !== groupId) {
    throw new AppError('Event not found', 404);
  }

  if (event.creatorId !== req.user.id) {
    throw new AppError('You do not have permission to update this event', 403);
  }

  const updatedEvent = await prisma.event.update({
    where: { id: eventId },
    data: {
      title,
      description,
      location,
      startTime: startTime ? new Date(startTime) : undefined,
      endTime: endTime ? new Date(endTime) : undefined,
      isAllDay,
    },
  });

  res.status(200).json({
    success: true,
    message: 'Event updated successfully',
    data: updatedEvent,
  });
};

export const deleteEvent = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, eventId } = req.params;

  const event = await prisma.event.findUnique({
    where: { id: eventId },
  });

  if (!event || event.groupId !== groupId) {
    throw new AppError('Event not found', 404);
  }

  if (event.creatorId !== req.user.id) {
    throw new AppError('You do not have permission to delete this event', 403);
  }

  await prisma.event.delete({
    where: { id: eventId },
  });

  res.status(200).json({
    success: true,
    message: 'Event deleted successfully',
  });
};

export const getEvents = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId } = req.params;
  const { from, to } = req.query;

  const where: any = { groupId };

  if (from) {
    where.startTime = { gte: new Date(from as string) };
  }
  if (to) {
    where.endTime = { lte: new Date(to as string) };
  }

  const events = await prisma.event.findMany({
    where,
    include: {
      creator: {
        select: {
          id: true,
          username: true,
          displayName: true,
          profilePhoto: true,
        },
      },
      attendees: {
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
    orderBy: { startTime: 'asc' },
  });

  res.status(200).json({
    success: true,
    data: events,
  });
};

export const attendEvent = async (req: AuthenticatedRequest, res: Response) => {
  const { groupId, eventId } = req.params;
  const { status } = req.body;

  const event = await prisma.event.findUnique({
    where: { id: eventId },
  });

  if (!event || event.groupId !== groupId) {
    throw new AppError('Event not found', 404);
  }

  // Check if already attending
  const existingAttendee = await prisma.eventAttendee.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId: req.user.id,
      },
    },
  });

  if (existingAttendee) {
    await prisma.eventAttendee.update({
      where: { id: existingAttendee.id },
      data: { status },
    });
  } else {
    await prisma.eventAttendee.create({
      data: {
        eventId,
        userId: req.user.id,
        status,
      },
    });
  }

  res.status(200).json({
    success: true,
    message: 'Event attendance updated successfully',
  });
};