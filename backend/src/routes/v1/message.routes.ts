import express from 'express';
import { 
  getMessages,
  getMessageById,
  sendMessage,
  deleteMessage,
  editMessage,
  forwardMessage,
  scheduleMessage,
  reactToMessage,
  getMessageReactions,
  pinMessage,
  unpinMessage,
  starMessage,
  unstarMessage,
  getStarredMessages,
  searchMessages,
  getMediaMessages,
  getVoiceMessages
} from '../../controllers/message.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  sendMessageSchema,
  editMessageSchema,
  forwardMessageSchema,
  scheduleMessageSchema,
  reactMessageSchema,
  searchMessagesSchema
} from '../../validators/message.validator';
import { uploadMedia } from '../../middleware/upload.middleware';

const router = express.Router();

// All message routes require authentication
router.use(authenticate);

// Main message routes
router.get('/chat/:chatId', getMessages);
router.get('/starred', getStarredMessages);
router.get('/search', validate(searchMessagesSchema), searchMessages);
router.get('/:chatId/media', getMediaMessages);
router.get('/:chatId/voice', getVoiceMessages);

// Message actions
router.post('/chat/:chatId', uploadMedia.array('media', 10), validate(sendMessageSchema), sendMessage);
router.put('/:messageId', validate(editMessageSchema), editMessage);
router.delete('/:messageId', deleteMessage);
router.post('/:messageId/forward', validate(forwardMessageSchema), forwardMessage);
router.post('/:messageId/schedule', validate(scheduleMessageSchema), scheduleMessage);

// Reactions
router.post('/:messageId/react', validate(reactMessageSchema), reactToMessage);
router.get('/:messageId/reactions', getMessageReactions);

// Pin/Star
router.post('/:messageId/pin', pinMessage);
router.post('/:messageId/unpin', unpinMessage);
router.post('/:messageId/star', starMessage);
router.post('/:messageId/unstar', unstarMessage);

// Get specific message
router.get('/:messageId', getMessageById);

export default router;