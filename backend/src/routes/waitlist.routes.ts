import { Router } from 'express';
import { waitlistController } from '../controllers/waitlist.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/offer/:token', waitlistController.getOffer);
router.get('/my', authenticateToken, waitlistController.getMyWaitlists);

export default router;
