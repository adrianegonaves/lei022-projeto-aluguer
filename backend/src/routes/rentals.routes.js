import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import * as rentalsController from '../controllers/rentals.controller.js';

const router = Router();

router.use(requireAuth);
router.get('/', rentalsController.listRentals);
router.get('/:id', rentalsController.getRental);
router.post('/:id/return', rentalsController.returnRental);

export default router;