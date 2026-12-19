import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
// Phase 3: /transactions   Phase 6: /budgets   Phase 5: /analytics

export default router;
