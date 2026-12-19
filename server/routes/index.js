import { Router } from 'express';
import healthRoutes from './healthRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
// Phase 2: /auth   Phase 3: /transactions   Phase 6: /budgets   Phase 5: /analytics

export default router;
