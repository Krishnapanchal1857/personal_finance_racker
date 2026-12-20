import { Router } from 'express';
import * as controller from '../controllers/budgetController.js';
import { protect } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { budgetSchema, budgetQuerySchema } from '../utils/schemas.js';

const router = Router();
router.use(protect);

router.post('/', validate(budgetSchema), controller.create);
router.get('/', validateQuery(budgetQuerySchema), controller.list);
router.put('/:id', validate(budgetSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
