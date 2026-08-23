import { prisma } from '../utils/prisma.js';

export class AnalyticsService {
  /**
   * Get organiser dashboard performance summary
   */
  async getOrganiserAnalytics(organiserId?: string) {
    const showWhere = organiserId ? { organiserId } : {};

    const shows = await prisma.show.findMany({
      where: showWhere,
      include: {
        venue: true,
        showSeats: true,
        bookings: {
          include: {
            bookingSeats: true,
          },
        },
        waitlistEntries: true,
      },
      orderBy: { startTime: 'desc' },
    });

    let totalRevenue = 0;
    let totalBookedSeats = 0;
    let totalCapacity = 0;
    let totalCancelledBookings = 0;
    let totalWaitlistOffers = 0;
    let totalWaitlistAccepted = 0;

    const categoryRevenue: Record<string, { revenue: number; ticketsSold: number }> = {
      STANDARD: { revenue: 0, ticketsSold: 0 },
      PREMIUM: { revenue: 0, ticketsSold: 0 },
      VIP: { revenue: 0, ticketsSold: 0 },
    };

    const showSummaries = shows.map((show) => {
      let showRevenue = 0;
      let showBookedSeats = 0;
      let showCancelledCount = 0;

      for (const booking of show.bookings) {
        if (booking.status === 'CONFIRMED') {
          showRevenue += booking.totalAmount;
          showBookedSeats += booking.bookingSeats.length;

          for (const bSeat of booking.bookingSeats) {
            const cat = bSeat.category;
            if (categoryRevenue[cat]) {
              categoryRevenue[cat].revenue += bSeat.priceAtBooking;
              categoryRevenue[cat].ticketsSold += 1;
            }
          }
        } else if (booking.status === 'CANCELLED') {
          showCancelledCount++;
        }
      }

      totalRevenue += showRevenue;
      totalBookedSeats += showBookedSeats;
      totalCapacity += show.showSeats.length;
      totalCancelledBookings += showCancelledCount;

      const waitlistWaiting = show.waitlistEntries.filter((w) => w.status === 'WAITING').length;
      const waitlistOffered = show.waitlistEntries.filter((w) => w.status === 'OFFERED').length;
      const waitlistAccepted = show.waitlistEntries.filter((w) => w.status === 'ACCEPTED').length;

      totalWaitlistOffers += waitlistOffered + waitlistAccepted;
      totalWaitlistAccepted += waitlistAccepted;

      const occupancyRate = show.showSeats.length > 0
        ? Math.round((showBookedSeats / show.showSeats.length) * 100)
        : 0;

      return {
        showId: show.id,
        title: show.title,
        type: show.type,
        startTime: show.startTime,
        venueName: show.venue.name,
        totalSeats: show.showSeats.length,
        bookedSeats: showBookedSeats,
        occupancyRate,
        revenue: showRevenue,
        cancellations: showCancelledCount,
        waitlistStats: {
          waiting: waitlistWaiting,
          offered: waitlistOffered,
          accepted: waitlistAccepted,
        },
      };
    });

    const overallOccupancy = totalCapacity > 0
      ? Math.round((totalBookedSeats / totalCapacity) * 100)
      : 0;

    return {
      totalShows: shows.length,
      totalRevenue,
      totalBookedSeats,
      totalCapacity,
      overallOccupancy,
      totalCancelledBookings,
      waitlistConversionRate: totalWaitlistOffers > 0
        ? Math.round((totalWaitlistAccepted / totalWaitlistOffers) * 100)
        : 0,
      categoryBreakdown: categoryRevenue,
      shows: showSummaries,
    };
  }
}

export const analyticsService = new AnalyticsService();
