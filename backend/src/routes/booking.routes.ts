import { Router } from 'express';
import { bookingController } from '../controllers/booking.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/confirm', authenticateToken, bookingController.confirm);
router.get('/my', authenticateToken, bookingController.getMyBookings);
router.get('/:id', authenticateToken, bookingController.getById);
router.post('/:id/cancel', authenticateToken, bookingController.cancel);

export default router;
