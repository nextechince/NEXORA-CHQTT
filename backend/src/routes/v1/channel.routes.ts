import express from 'express';
import { 
  getChannels,
  getChannelById,
  createChannel,
  updateChannel,
  deleteChannel,
  getChannelSubscribers,
  subscribeToChannel,
  unsubscribeFromChannel,
  getChannelPosts,
  createChannelPost,
  updateChannelPost,
  deleteChannelPost,
  pinChannelPost,
  unpinChannelPost,
  scheduleChannelPost,
  getChannelComments,
  createChannelComment,
  deleteChannelComment,
  getChannelLink,
  regenerateChannelLink
} from '../../controllers/channel.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  createChannelSchema,
  updateChannelSchema,
  createChannelPostSchema,
  updateChannelPostSchema,
  scheduleChannelPostSchema,
  createChannelCommentSchema
} from '../../validators/channel.validator';

const router = express.Router();

// All channel routes require authentication
router.use(authenticate);

// Main channel routes
router.get('/', getChannels);
router.post('/', validate(createChannelSchema), createChannel);

// Specific channel routes
router.get('/:channelId', getChannelById);
router.put('/:channelId', validate(updateChannelSchema), updateChannel);
router.delete('/:channelId', deleteChannel);

// Subscribers
router.get('/:channelId/subscribers', getChannelSubscribers);
router.post('/:channelId/subscribe', subscribeToChannel);
router.post('/:channelId/unsubscribe', unsubscribeFromChannel);

// Posts
router.get('/:channelId/posts', getChannelPosts);
router.post('/:channelId/posts', validate(createChannelPostSchema), createChannelPost);
router.put('/:channelId/posts/:postId', validate(updateChannelPostSchema), updateChannelPost);
router.delete('/:channelId/posts/:postId', deleteChannelPost);
router.post('/:channelId/posts/:postId/pin', pinChannelPost);
router.post('/:channelId/posts/:postId/unpin', unpinChannelPost);
router.post('/:channelId/posts/schedule', validate(scheduleChannelPostSchema), scheduleChannelPost);

// Comments
router.get('/:channelId/posts/:postId/comments', getChannelComments);
router.post('/:channelId/posts/:postId/comments', validate(createChannelCommentSchema), createChannelComment);
router.delete('/:channelId/posts/:postId/comments/:commentId', deleteChannelComment);

// Channel link
router.get('/:channelId/link', getChannelLink);
router.post('/:channelId/link/regenerate', regenerateChannelLink);

export default router;