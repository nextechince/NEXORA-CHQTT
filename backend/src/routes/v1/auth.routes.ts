import express from 'express';
import { 
  register, 
  verifyOTP, 
  login, 
  refreshToken, 
  logout,
  resendOTP,
  forgotAccount,
  recoverAccount
} from '../../controllers/auth.controller';
import { validate } from '../../middleware/validation.middleware';
import { 
  registerSchema, 
  verifyOTPSchema, 
  loginSchema, 
  refreshTokenSchema,
  resendOTPSchema,
  forgotAccountSchema,
  recoverAccountSchema
} from '../../validators/auth.validator';
import { authRateLimiter } from '../../middleware/rate-limit.middleware';

const router = express.Router();

// Public routes with rate limiting
router.post('/register', authRateLimiter, validate(registerSchema), register);
router.post('/verify-otp', authRateLimiter, validate(verifyOTPSchema), verifyOTP);
router.post('/login', authRateLimiter, validate(loginSchema), login);
router.post('/refresh-token', validate(refreshTokenSchema), refreshToken);
router.post('/resend-otp', authRateLimiter, validate(resendOTPSchema), resendOTP);
router.post('/forgot-account', authRateLimiter, validate(forgotAccountSchema), forgotAccount);
router.post('/recover-account', authRateLimiter, validate(recoverAccountSchema), recoverAccount);
router.post('/logout', logout);

export default router;