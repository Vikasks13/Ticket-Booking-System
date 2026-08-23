import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { venueService } from '../services/venue.service.js';

const createVenueSchema = z.object({
  name: z.string().min(2, 'Venue name required'),
  address: z.string().min(3, 'Address required'),
  city: z.string().min(2, 'City required'),
  totalRows: z.number().int().min(1).max(26),
  totalColumns: z.number().int().min(1).max(30),
  seatLayoutConfig: z.any().optional(),
});

export class VenueController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const venues = await venueService.getAllVenues();
      res.status(200).json({ success: true, data: venues });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const venue = await venueService.getVenueById(req.params.id);
      res.status(200).json({ success: true, data: venue });
    } catch (err) {
      next(err);
    }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createVenueSchema.parse(req.body);
      const venue = await venueService.createVenue(data);
      res.status(201).json({
        success: true,
        message: 'Venue and seat layout created successfully',
        data: venue,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const venueController = new VenueController();
