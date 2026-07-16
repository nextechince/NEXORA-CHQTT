import express from 'express';
import { 
  getProfile, 
  updateProfile, 
  updateUsername,
  updateBio,
  changeProfilePhoto,
  deleteProfilePhoto,
  getUserById,
  searchUsers,
  getOnlineStatus,
  getBlockedUsers,
  blockUser,
  unblockUser,
  getPrivacySettings,
  updatePrivacySettings,
  getActiveSessions,
  revokeSession,
  revokeAllSessions
} from '../../controllers/user.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { 
  updateProfileSchema, 
  updateUsernameSchema,
  updateBioSchema,
  blockUserSchema,
  privacySettingsSchema
} from '../../validators/user.validator';
import { uploadProfilePhoto } from '../../middleware/upload.middleware';

const router = express.Router();

// All user routes require authentication
router.use(authenticate);

// Profile routes
router.get('/profile', getProfile);
router.put('/profile', validate(updateProfileSchema), updateProfile);
router.put('/username', validate(updateUsernameSchema), updateUsername);
router.put('/bio', validate(updateBioSchema), updateBio);
router.post('/profile-photo', uploadProfilePhoto.single('photo'), changeProfilePhoto);
router.delete('/profile-photo', deleteProfilePhoto);

// User search
router.get('/search', searchUsers);
router.get('/:userId', getUserById);

// Privacy settings
router.get('/privacy', getPrivacySettings);
router.put('/privacy', validate(privacySettingsSchema), updatePrivacySettings);

// Block management
router.get('/blocked', getBlockedUsers);
router.post('/block', validate(blockUserSchema), blockUser);
router.delete('/unblock/:userId', unblockUser);

// Sessions
router.get('/sessions', getActiveSessions);
router.delete('/sessions/:sessionId', revokeSession);
router.delete('/sessions/all', revokeAllSessions);

// Online status
router.get('/:userId/status', getOnlineStatus);

export default router;