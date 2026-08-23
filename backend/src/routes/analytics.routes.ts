import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller.js';
import { authenticateToken, requireRole } from '../middleware/auth.middleware.js';

const router = Router();

router.get(
  '/organiser-summary',
  authenticateToken,
  requireRole(['ADMIN', 'ORGANISER']),
  analyticsController.getSummary
);

// Dev / test inspection endpoint for sent emails and tokens
router.get('/dev-emails', analyticsController.getDevEmails);

export default router;
