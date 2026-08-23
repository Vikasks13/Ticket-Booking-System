import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { waitlistService } from '../services/waitlist.service.js';
import { AuthRequest } from '../types/index.js';

const joinSchema = z.object({
  category: z.enum(['STANDARD', 'PREMIUM', 'VIP']),
});

export class WaitlistController {
  async join(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      const showId = req.params.showId;
      const { category } = joinSchema.parse(req.body);

      const result = await waitlistService.joinWaitlist(
        showId,
        category,
        req.user.id
      );

      res.status(201).json({
        success: true,
        message: 'Successfully joined waitlist queue',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getOffer(req: Request, res: Response, next: NextFunction) {
    try {
      const offerToken = req.params.token;
      const offer = await waitlistService.getOfferByToken(offerToken);

      res.status(200).json({
        success: true,
        data: offer,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyWaitlists(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      const entries = await waitlistService.getUserWaitlists(req.user.id);
      res.status(200).json({
        success: true,
        data: entries,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const waitlistController = new WaitlistController();
