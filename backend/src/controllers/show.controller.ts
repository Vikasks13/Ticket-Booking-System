import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { showService } from '../services/show.service.js';
import { AuthRequest } from '../types/index.js';

const createShowSchema = z.object({
  title: z.string().min(2, 'Show title required'),
  description: z.string().optional(),
  type: z.enum(['MOVIE', 'CONCERT']),
  posterUrl: z.string().optional(),
  venueId: z.string().min(1, 'Venue ID required'),
  startTime: z.string().min(1, 'Start time required'),
  endTime: z.string().min(1, 'End time required'),
  categoryPricing: z.record(z.string(), z.number()).optional(),
});

export class ShowController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const { search, type, venueId, date, organiserId } = req.query;
      const shows = await showService.getAllShows({
        search: search as string,
        type: type as any,
        venueId: venueId as string,
        date: date as string,
        organiserId: organiserId as string,
      });
      res.status(200).json({ success: true, data: shows });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const show = await showService.getShowById(req.params.id, req.user?.id);
      res.status(200).json({ success: true, data: show });
    } catch (err) {
      next(err);
    }
  }

  async create(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
      }
      const data = createShowSchema.parse(req.body);
      const show = await showService.createShow(data as any, req.user.id);
      res.status(201).json({
        success: true,
        message: 'Show created and seats instantiated successfully',
        data: show,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const showController = new ShowController();
