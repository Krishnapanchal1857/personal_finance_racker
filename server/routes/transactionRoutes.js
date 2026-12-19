import { Router } from 'express';
import * as controller from '../controllers/transactionController.js';
import { protect } from '../middleware/auth.js';
import { validate, validateQuery } from '../middleware/validate.js';
import { transactionSchema, transactionQuerySchema } from '../utils/schemas.js';

const router = Router();
router.use(protect);

router.post('/', validate(transactionSchema), controller.create);
router.get('/', validateQuery(transactionQuerySchema), controller.list);
router.get('/:id', controller.getOne);
router.put('/:id', validate(transactionSchema), controller.update);
router.delete('/:id', controller.remove);

export default router;
