import { asyncHandler } from '../middleware/asyncHandler';
import { Router } from 'express';
import {
  register,
  login,
  getMe,
} from '../controllers/authController';
import { validateRequest } from '../middleware/validate';
import { requireAuth } from '../middleware/auth';
import { registerSchema, loginSchema } from '../validators/auth';

const router = Router();

router.post('/register', validateRequest(registerSchema), asyncHandler(register));
router.post('/login', validateRequest(loginSchema), asyncHandler(login));
router.get('/me', requireAuth, asyncHandler(getMe));

export default router;