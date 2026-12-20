import { Router } from 'express';
import * as controller from '../controllers/analyticsController.js';
import { protect } from '../middleware/auth.js';
import { validateQuery } from '../middleware/validate.js';
import { summaryQuerySchema, categoryExpensesQuerySchema, monthlyTrendsQuerySchema, balanceTrendsQuerySchema } from '../utils/schemas.js';

const router = Router();
router.use(protect);

router.get('/summary', validateQuery(summaryQuerySchema), controller.summary);
router.get('/category-expenses', validateQuery(categoryExpensesQuerySchema), controller.categoryExpenses);
router.get('/monthly-trends', validateQuery(monthlyTrendsQuerySchema), controller.monthlyTrends);
router.get('/balance-trends', validateQuery(balanceTrendsQuerySchema), controller.balanceTrends);

export default router;
