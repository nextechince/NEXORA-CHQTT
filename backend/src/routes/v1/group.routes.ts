import express from 'express';
import { 
  getGroups,
  getGroupById,
  createGroup,
  updateGroup,
  deleteGroup,
  getGroupMembers,
  addGroupMembers,
  removeGroupMember,
  updateMemberRole,
  getGroupInvites,
  sendGroupInvite,
  acceptGroupInvite,
  declineGroupInvite,
  getJoinRequests,
  approveJoinRequest,
  rejectJoinRequest,
  createJoinRequest,
  getGroupLink,
  regenerateGroupLink,
  createPoll,
  votePoll,
  getPolls,
  createEvent,
  updateEvent,
  deleteEvent,
  getEvents,
  attendEvent
} from '../../controllers/group.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  createGroupSchema,
  updateGroupSchema,
  addGroupMembersSchema,
  updateMemberRoleSchema,
  sendGroupInviteSchema,
  createPollSchema,
  votePollSchema,
  createEventSchema,
  updateEventSchema
} from '../../validators/group.validator';

const router = express.Router();

// All group routes require authentication
router.use(authenticate);

// Main group routes
router.get('/', getGroups);
router.post('/', validate(createGroupSchema), createGroup);

// Specific group routes
router.get('/:groupId', getGroupById);
router.put('/:groupId', validate(updateGroupSchema), updateGroup);
router.delete('/:groupId', deleteGroup);

// Members
router.get('/:groupId/members', getGroupMembers);
router.post('/:groupId/members', validate(addGroupMembersSchema), addGroupMembers);
router.delete('/:groupId/members/:userId', removeGroupMember);
router.put('/:groupId/members/:userId/role', validate(updateMemberRoleSchema), updateMemberRole);

// Invites
router.get('/:groupId/invites', getGroupInvites);
router.post('/:groupId/invite', validate(sendGroupInviteSchema), sendGroupInvite);
router.post('/invite/:inviteId/accept', acceptGroupInvite);
router.post('/invite/:inviteId/decline', declineGroupInvite);

// Join requests
router.get('/:groupId/requests', getJoinRequests);
router.post('/:groupId/request', createJoinRequest);
router.post('/:groupId/request/:requestId/approve', approveJoinRequest);
router.post('/:groupId/request/:requestId/reject', rejectJoinRequest);

// Group link
router.get('/:groupId/link', getGroupLink);
router.post('/:groupId/link/regenerate', regenerateGroupLink);

// Polls
router.post('/:groupId/polls', validate(createPollSchema), createPoll);
router.post('/:groupId/polls/:pollId/vote', validate(votePollSchema), votePoll);
router.get('/:groupId/polls', getPolls);

// Events
router.post('/:groupId/events', validate(createEventSchema), createEvent);
router.put('/:groupId/events/:eventId', validate(updateEventSchema), updateEvent);
router.delete('/:groupId/events/:eventId', deleteEvent);
router.get('/:groupId/events', getEvents);
router.post('/:groupId/events/:eventId/attend', attendEvent);

export default router;