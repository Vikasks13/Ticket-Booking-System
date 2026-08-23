import { Router } from 'express';
import { showController } from '../controllers/show.controller.js';
import { seatController } from '../controllers/seat.controller.js';
import { waitlistController } from '../controllers/waitlist.controller.js';
import { authenticateToken, optionalAuth, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

// Public / optionally authenticated show endpoints
router.get('/', showController.getAll);
router.get('/:id', optionalAuth, showController.getById);

// Organiser / Admin show creation
router.post('/', authenticateToken, requireRole(['ADMIN', 'ORGANISER']), showController.create);

// Seat holding & releasing
router.post('/:showId/hold', authenticateToken, seatController.holdSeats);
router.post('/:showId/release', authenticateToken, seatController.releaseSeats);

// Category FIFO waitlist join
router.post('/:showId/waitlist', authenticateToken, waitlistController.join);

export default router;
