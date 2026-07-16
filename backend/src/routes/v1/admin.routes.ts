import express from 'express';
import { 
  getDashboardStats,
  getUsers,
  getUserDetails,
  updateUserStatus,
  deleteUser,
  banUser,
  unbanUser,
  getReports,
  getReportById,
  resolveReport,
  rejectReport,
  getGroups,
  getGroupDetails,
  deleteGroup,
  getChannels,
  getChannelDetails,
  deleteChannel,
  getAnalytics,
  getSystemLogs,
  sendBroadcastNotification,
  getStorageStats,
  getActiveUsers
} from '../../controllers/admin.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireAdmin } from '../../middleware/admin.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  banUserSchema,
  resolveReportSchema,
  broadcastNotificationSchema
} from '../../validators/admin.validator';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats);

// User management
router.get('/users', getUsers);
router.get('/users/:userId', getUserDetails);
router.put('/users/:userId/status', updateUserStatus);
router.delete('/users/:userId', deleteUser);
router.post('/users/:userId/ban', validate(banUserSchema), banUser);
router.post('/users/:userId/unban', unbanUser);

// Report management
router.get('/reports', getReports);
router.get('/reports/:reportId', getReportById);
router.post('/reports/:reportId/resolve', validate(resolveReportSchema), resolveReport);
router.post('/reports/:reportId/reject', rejectReport);

// Group management
router.get('/groups', getGroups);
router.get('/groups/:groupId', getGroupDetails);
router.delete('/groups/:groupId', deleteGroup);

// Channel management
router.get('/channels', getChannels);
router.get('/channels/:channelId', getChannelDetails);
router.delete('/channels/:channelId', deleteChannel);

// Analytics
router.get('/analytics', getAnalytics);
router.get('/analytics/active-users', getActiveUsers);

// System
router.get('/logs', getSystemLogs);
router.get('/storage', getStorageStats);

// Broadcasting
router.post('/broadcast', validate(broadcastNotificationSchema), sendBroadcastNotification);

export default router;