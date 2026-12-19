import { Router } from 'express';
import * as controller from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { registerSchema, loginSchema, updateProfileSchema, changePasswordSchema } from '../utils/schemas.js';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), controller.register);
router.post('/login', authLimiter, validate(loginSchema), controller.login);
router.get('/me', protect, controller.me);
router.put('/me', protect, validate(updateProfileSchema), controller.updateMe);
router.put('/password', protect, authLimiter, validate(changePasswordSchema), controller.updatePassword);

export default router;
