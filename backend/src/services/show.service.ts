import { SeatCategory, ShowType } from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { CreateShowPayload } from '../types/index.js';

export class ShowService {
  /**
   * List all shows with optional search & filters
   */
  async getAllShows(filters?: {
    search?: string;
    type?: ShowType;
    venueId?: string;
    date?: string;
    organiserId?: string;
  }) {
    const where: any = {
      status: 'PUBLISHED',
    };

    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search } },
        { description: { contains: filters.search } },
      ];
    }

    if (filters?.type) {
      where.type = filters.type;
    }

    if (filters?.venueId) {
      where.venueId = filters.venueId;
    }

    if (filters?.organiserId) {
      where.organiserId = filters.organiserId;
    }

    if (filters?.date) {
      const startOfDay = new Date(filters.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(filters.date);
      endOfDay.setHours(23, 59, 59, 999);

      where.startTime = {
        gte: startOfDay,
        lte: endOfDay,
      };
    }

    const shows = await prisma.show.findMany({
      where,
      include: {
        venue: true,
        organiser: { select: { id: true, name: true, email: true } },
        _count: {
          select: { showSeats: true, bookings: true },
        },
      },
      orderBy: { startTime: 'asc' },
    });

    // Compute live availability stats for each show
    const now = new Date();
    const showsWithStats = await Promise.all(
      shows.map(async (show) => {
        const seats = await prisma.showSeat.findMany({
          where: { showId: show.id },
          select: { status: true, holdExpiresAt: true, category: true, price: true },
        });

        let availableCount = 0;
        let bookedCount = 0;
        let heldCount = 0;

        const categoryStats: Record<string, { total: number; available: number; price: number }> = {};

        for (const seat of seats) {
          if (!categoryStats[seat.category]) {
            categoryStats[seat.category] = { total: 0, available: 0, price: seat.price };
          }
          categoryStats[seat.category].total++;

          if (seat.status === 'BOOKED') {
            bookedCount++;
          } else if (
            (seat.status === 'HELD' || seat.status === 'OFFERED') &&
            seat.holdExpiresAt &&
            new Date(seat.holdExpiresAt) > now
          ) {
            heldCount++;
          } else {
            availableCount++;
            categoryStats[seat.category].available++;
          }
        }

        return {
          ...show,
          categoryPricing: JSON.parse(show.categoryPricing || '{}'),
          totalSeats: seats.length,
          availableSeats: availableCount,
          bookedSeats: bookedCount,
          heldSeats: heldCount,
          isSoldOut: availableCount === 0,
          categoryStats,
        };
      })
    );

    return showsWithStats;
  }

  /**
   * Get complete show details along with live seat map
   */
  async getShowById(id: string, currentUserId?: string) {
    const show = await prisma.show.findUnique({
      where: { id },
      include: {
        venue: true,
        organiser: { select: { id: true, name: true, email: true } },
      },
    });

    if (!show) {
      throw { statusCode: 404, message: 'Show not found' };
    }

    const now = new Date();
    const showSeats = await prisma.showSeat.findMany({
      where: { showId: id },
      orderBy: [{ rowLabel: 'asc' }, { seatNumber: 'asc' }],
    });

    // Format seats with computed live status
    const formattedSeats = showSeats.map((seat) => {
      let liveStatus = seat.status;
      const isExpired = seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now;

      // Lazy evaluation: if held/offered but expired, treat as available
      if ((seat.status === 'HELD' || seat.status === 'OFFERED') && isExpired) {
        liveStatus = 'AVAILABLE';
      }

      return {
        id: seat.id,
        seatId: seat.seatId,
        seatCode: seat.seatCode,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        category: seat.category,
        price: seat.price,
        status: liveStatus,
        isHeldByMe: (seat.status === 'HELD' || seat.status === 'OFFERED') && seat.heldByUserId === currentUserId && !isExpired,
        holdExpiresAt: seat.holdExpiresAt,
      };
    });

    // Check sold-out status per category
    const categoryStatus: Record<string, { total: number; available: number; isSoldOut: boolean; price: number }> = {};
    const pricing = JSON.parse(show.categoryPricing || '{}');

    for (const seat of formattedSeats) {
      if (!categoryStatus[seat.category]) {
        categoryStatus[seat.category] = {
          total: 0,
          available: 0,
          isSoldOut: false,
          price: pricing[seat.category] || seat.price,
        };
      }
      categoryStatus[seat.category].total++;
      if (seat.status === 'AVAILABLE') {
        categoryStatus[seat.category].available++;
      }
    }

    for (const cat of Object.keys(categoryStatus)) {
      categoryStatus[cat].isSoldOut = categoryStatus[cat].available === 0;
    }

    return {
      ...show,
      categoryPricing: pricing,
      seats: formattedSeats,
      categoryStatus,
      totalSeats: formattedSeats.length,
      availableSeats: formattedSeats.filter((s) => s.status === 'AVAILABLE').length,
    };
  }

  /**
   * Create a new Show and instantiate per-show seats from the venue layout
   */
  async createShow(payload: CreateShowPayload, organiserId: string) {
    const venue = await prisma.venue.findUnique({
      where: { id: payload.venueId },
      include: { seats: true },
    });

    if (!venue) {
      throw { statusCode: 404, message: 'Venue not found' };
    }

    if (venue.seats.length === 0) {
      throw { statusCode: 400, message: 'Venue does not have any configured seats' };
    }

    const pricing = payload.categoryPricing || {
      STANDARD: 25,
      PREMIUM: 45,
      VIP: 80,
    };

    const show = await prisma.$transaction(async (tx) => {
      const newShow = await tx.show.create({
        data: {
          title: payload.title,
          description: payload.description,
          type: payload.type,
          posterUrl: payload.posterUrl,
          venueId: payload.venueId,
          organiserId,
          startTime: new Date(payload.startTime),
          endTime: new Date(payload.endTime),
          categoryPricing: JSON.stringify(pricing),
          status: 'PUBLISHED',
        },
      });

      // Instantiate one ShowSeat for each physical seat in the venue
      for (const seat of venue.seats) {
        const seatPrice = Number(pricing[seat.category]) || 30.0;
        await tx.showSeat.create({
          data: {
            showId: newShow.id,
            seatId: seat.id,
            seatCode: seat.seatCode,
            rowLabel: seat.rowLabel,
            seatNumber: seat.seatNumber,
            category: seat.category,
            price: seatPrice,
            status: 'AVAILABLE',
          },
        });
      }

      return newShow;
    });

    return this.getShowById(show.id);
  }
}

export const showService = new ShowService();
