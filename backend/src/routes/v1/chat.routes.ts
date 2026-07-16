import express from 'express';
import { 
  getChats,
  getChatById,
  createPrivateChat,
  createGroupChat,
  updateChat,
  deleteChat,
  archiveChat,
  unarchiveChat,
  pinChat,
  unpinChat,
  muteChat,
  unmuteChat,
  getChatParticipants,
  addParticipant,
  removeParticipant,
  updateParticipantRole,
  leaveChat,
  getPinnedChats,
  getArchivedChats,
  searchChats
} from '../../controllers/chat.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  createPrivateChatSchema,
  createGroupChatSchema,
  updateChatSchema,
  addParticipantSchema,
  updateParticipantRoleSchema,
  searchChatsSchema
} from '../../validators/chat.validator';

const router = express.Router();

// All chat routes require authentication
router.use(authenticate);

// Main chat routes
router.get('/', getChats);
router.get('/pinned', getPinnedChats);
router.get('/archived', getArchivedChats);
router.get('/search', validate(searchChatsSchema), searchChats);
router.post('/private', validate(createPrivateChatSchema), createPrivateChat);
router.post('/group', validate(createGroupChatSchema), createGroupChat);

// Specific chat routes
router.get('/:chatId', getChatById);
router.put('/:chatId', validate(updateChatSchema), updateChat);
router.delete('/:chatId', deleteChat);

// Chat actions
router.post('/:chatId/archive', archiveChat);
router.post('/:chatId/unarchive', unarchiveChat);
router.post('/:chatId/pin', pinChat);
router.post('/:chatId/unpin', unpinChat);
router.post('/:chatId/mute', muteChat);
router.post('/:chatId/unmute', unmuteChat);

// Participants
router.get('/:chatId/participants', getChatParticipants);
router.post('/:chatId/participants', validate(addParticipantSchema), addParticipant);
router.delete('/:chatId/participants/:userId', removeParticipant);
router.put('/:chatId/participants/:userId/role', validate(updateParticipantRoleSchema), updateParticipantRole);
router.post('/:chatId/leave', leaveChat);

export default router;