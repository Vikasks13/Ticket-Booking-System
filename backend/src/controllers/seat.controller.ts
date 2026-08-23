import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { seatHoldService } from '../services/seat-hold.service.js';
import { AuthRequest } from '../types/index.js';

const holdSchema = z.object({
  seatIds: z.array(z.string()).min(1, 'Select at least 1 seat'),
  ttlMinutes: z.number().optional(),
});

const releaseSchema = z.object({
  seatIds: z.array(z.string()).min(1, 'Specify seats to release'),
});

export class SeatController {
  async holdSeats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required to hold seats' });
        return;
      }

      const showId = req.params.showId;
      const { seatIds, ttlMinutes } = holdSchema.parse(req.body);

      const result = await seatHoldService.holdSeats(
        showId,
        seatIds,
        req.user.id,
        ttlMinutes
      );

      res.status(200).json({
        success: true,
        message: 'Seats held successfully',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async releaseSeats(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      const showId = req.params.showId;
      const { seatIds } = releaseSchema.parse(req.body);

      const result = await seatHoldService.releaseSeats(
        showId,
        seatIds,
        req.user.id
      );

      res.status(200).json({
        success: true,
        message: 'Seats released',
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const seatController = new SeatController();
