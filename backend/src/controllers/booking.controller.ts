import { Response, NextFunction } from 'express';
import { z } from 'zod';
import { bookingService } from '../services/booking.service.js';
import { AuthRequest } from '../types/index.js';

const confirmSchema = z.object({
  seatIds: z.array(z.string()).min(1, 'Select at least 1 seat to confirm'),
  offerToken: z.string().optional(),
  paymentToken: z.string().optional(),
});

export class BookingController {
  async confirm(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      const { seatIds, offerToken } = confirmSchema.parse(req.body);
      const booking = await bookingService.confirmBooking(
        req.user.id,
        seatIds,
        offerToken
      );

      res.status(201).json({
        success: true,
        message: 'Booking confirmed successfully! Confirmation email and QR ticket sent.',
        data: booking,
      });
    } catch (err) {
      next(err);
    }
  }

  async cancel(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      const bookingId = req.params.id;
      const result = await bookingService.cancelBooking(
        bookingId,
        req.user.id,
        req.user.role
      );

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  async getMyBookings(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      const bookings = await bookingService.getUserBookings(req.user.id);
      res.status(200).json({
        success: true,
        data: bookings,
      });
    } catch (err) {
      next(err);
    }
  }

  async getById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const booking = await bookingService.getBookingById(
        req.params.id,
        req.user?.role === 'ADMIN' ? undefined : req.user?.id
      );

      res.status(200).json({
        success: true,
        data: booking,
      });
    } catch (err) {
      next(err);
    }
  }
}

export const bookingController = new BookingController();
