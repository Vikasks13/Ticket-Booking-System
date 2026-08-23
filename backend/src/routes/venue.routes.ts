import { Router } from 'express';
import { venueController } from '../controllers/venue.controller.js';
import { authenticateToken, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', venueController.getAll);
router.get('/:id', venueController.getById);
router.post('/', authenticateToken, requireRole(['ADMIN']), venueController.create);

export default router;
