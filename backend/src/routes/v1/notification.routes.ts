import express from 'express';
import { 
  getNotifications,
  getNotificationById,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  clearAllNotifications,
  getUnreadCount,
  registerDevice,
  unregisterDevice,
  getNotificationPreferences,
  updateNotificationPreferences,
  sendTestNotification
} from '../../controllers/notification.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  registerDeviceSchema,
  updatePreferencesSchema
} from '../../validators/notification.validator';

const router = express.Router();

// All notification routes require authentication
router.use(authenticate);

// Main notification routes
router.get('/', getNotifications);
router.get('/unread-count', getUnreadCount);
router.post('/mark-all-read', markAllAsRead);
router.delete('/clear-all', clearAllNotifications);

// Specific notification routes
router.get('/:notificationId', getNotificationById);
router.post('/:notificationId/read', markAsRead);
router.delete('/:notificationId', deleteNotification);

// Device management
router.post('/devices', validate(registerDeviceSchema), registerDevice);
router.delete('/devices/:deviceId', unregisterDevice);

// Preferences
router.get('/preferences', getNotificationPreferences);
router.put('/preferences', validate(updatePreferencesSchema), updateNotificationPreferences);

// Test
router.post('/test', sendTestNotification);

export default router;