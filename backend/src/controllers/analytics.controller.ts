import { Response, NextFunction } from 'express';
import { analyticsService } from '../services/analytics.service.js';
import { AuthRequest } from '../types/index.js';
import { sentEmailsLog } from '../services/email.service.js';

export class AnalyticsController {
  async getSummary(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const organiserId = req.user?.role === 'ORGANISER' ? req.user.id : undefined;
      const stats = await analyticsService.getOrganiserAnalytics(organiserId);

      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (err) {
      next(err);
    }
  }

  // Developer inbox endpoint to inspect sent confirmation emails / waitlist offer tokens
  async getDevEmails(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      res.status(200).json({
        success: true,
        data: sentEmailsLog,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const analyticsController = new AnalyticsController();
