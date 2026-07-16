import express from 'express';
import { 
  getCallHistory,
  getCallById,
  initiateCall,
  answerCall,
  endCall,
  getMissedCalls,
  deleteCallHistory,
  clearCallHistory
} from '../../controllers/call.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validation.middleware';
import { initiateCallSchema } from '../../validators/call.validator';

const router = express.Router();

// All call routes require authentication
router.use(authenticate);

// Main call routes
router.get('/', getCallHistory);
router.get('/missed', getMissedCalls);
router.delete('/', clearCallHistory);

// Specific call routes
router.get('/:callId', getCallById);
router.delete('/:callId', deleteCallHistory);
router.post('/initiate', validate(initiateCallSchema), initiateCall);
router.post('/:callId/answer', answerCall);
router.post('/:callId/end', endCall);

export default router;