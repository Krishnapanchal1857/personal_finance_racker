import { Router } from 'express';
import * as controller from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';
import { summaryQuerySchema } from '../utils/schemas.js';

const router = Router();
router.use(protect);

router.get('/summary', validateQuery(summaryQuerySchema), controller.summary);
// Phase 5: /category-expenses, /monthly-trends, /balance-trends

export default router;
