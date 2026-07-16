import express from 'express';
import { 
  uploadMedia,
  getMediaById,
  deleteMedia,
  getChatMedia,
  getMediaInfo,
  compressImage,
  getDownloadUrl
} from '../../controllers/media.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { uploadMedia as uploadMediaMiddleware } from '../../middleware/upload.middleware';
import { validate } from '../../middleware/validation.middleware';
import { mediaIdSchema } from '../../validators/media.validator';

const router = express.Router();

// All media routes require authentication
router.use(authenticate);

// Upload and get media
router.post('/upload', uploadMediaMiddleware.array('media', 10), uploadMedia);
router.get('/chat/:chatId', getChatMedia);
router.get('/:mediaId', getMediaById);
router.get('/:mediaId/info', getMediaInfo);
router.get('/:mediaId/download', getDownloadUrl);

// Media actions
router.delete('/:mediaId', deleteMedia);
router.post('/:mediaId/compress', compressImage);

export default router;