import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { generateBookingReference } from '../utils/reference.js';
import { generateTicketQRCode } from './qr.service.js';
import { emailService } from './email.service.js';
import { waitlistService } from './waitlist.service.js';
import { socketManager } from '../sockets/socket.manager.js';

export class BookingService {
  /**
   * Confirm held seats or waitlist offer into a permanent booking
   */
  async confirmBooking(userId: string, seatIds: string[], offerToken?: string) {
    if (!seatIds || seatIds.length === 0) {
      throw { statusCode: 400, message: 'No seats selected for confirmation' };
    }

    const now = new Date();
    const isPostgres = process.env.DATABASE_URL?.startsWith('postgres');

    // Run within a transactional lock
    const bookingResult = await prisma.$transaction(
      async (tx) => {
        // Fetch show and user
        const user = await tx.user.findUnique({ where: { id: userId } });
        if (!user) {
          throw { statusCode: 404, message: 'User not found' };
        }

        // Try row-locking the seats on PostgreSQL
        if (isPostgres) {
          try {
            await tx.$queryRaw`
              SELECT id FROM "show_seats"
              WHERE id IN (${Prisma.join(seatIds)})
              FOR UPDATE
            `;
          } catch {}
        }

        // Fetch seat states
        const seats = await tx.showSeat.findMany({
          where: { id: { in: seatIds } },
          include: { show: { include: { venue: true } } },
        });

        if (seats.length !== seatIds.length) {
          throw { statusCode: 404, message: 'One or more seats not found' };
        }

        const show = seats[0].show;
        const showId = show.id;

        // Ensure all seats belong to the same show
        if (seats.some((s) => s.showId !== showId)) {
          throw { statusCode: 400, message: 'All seats must belong to the same show' };
        }

        let waitlistEntryId: string | null = null;

        // If offer token provided, validate waitlist offer
        if (offerToken) {
          const offerEntry = await tx.waitlistEntry.findUnique({
            where: { offerToken },
          });

          if (
            !offerEntry ||
            offerEntry.userId !== userId ||
            offerEntry.status !== 'OFFERED' ||
            !offerEntry.offerExpiresAt ||
            new Date(offerEntry.offerExpiresAt) <= now
          ) {
            throw {
              statusCode: 410,
              message: 'Your waitlist offer is invalid or has expired',
            };
          }

          waitlistEntryId = offerEntry.id;
        }

        // Validate each seat status and TTL
        for (const seat of seats) {
          if (seat.status === 'BOOKED') {
            throw { statusCode: 409, message: `Seat ${seat.seatCode} is already booked` };
          }

          if (seat.status === 'AVAILABLE') {
            throw {
              statusCode: 400,
              message: `Seat ${seat.seatCode} was not held. Please hold seats before checking out.`,
            };
          }

          // Must be held by this user and not expired
          if (seat.heldByUserId !== userId) {
            throw {
              statusCode: 403,
              message: `Seat ${seat.seatCode} is held by a different customer`,
            };
          }

          if (seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now) {
            throw {
              statusCode: 410,
              message: `Hold on seat ${seat.seatCode} has expired. Please select your seats again.`,
            };
          }
        }

        const totalAmount = seats.reduce((sum, s) => sum + s.price, 0);
        const bookingReference = generateBookingReference();

        // Create booking
        const booking = await tx.booking.create({
          data: {
            bookingReference,
            userId,
            showId,
            status: 'CONFIRMED',
            totalAmount,
            paymentStatus: 'COMPLETED',
          },
        });

        // Create booking seat mappings
        for (const seat of seats) {
          await tx.bookingSeat.create({
            data: {
              bookingId: booking.id,
              showSeatId: seat.id,
              seatCode: seat.seatCode,
              category: seat.category as any,
              priceAtBooking: seat.price,
            },
          });
        }

        // Update show seats to BOOKED
        await tx.showSeat.updateMany({
          where: { id: { in: seatIds } },
          data: {
            status: 'BOOKED',
            heldByUserId: null,
            holdExpiresAt: null,
            version: { increment: 1 },
          },
        });

        // Record payment
        await tx.payment.create({
          data: {
            bookingId: booking.id,
            amount: totalAmount,
            provider: 'MOCK_PAYMENT_GATEWAY',
            status: 'COMPLETED',
          },
        });

        // If waitlist offer, mark accepted
        if (waitlistEntryId) {
          await tx.waitlistEntry.update({
            where: { id: waitlistEntryId },
            data: { status: 'ACCEPTED' },
          });
        }

        return {
          booking,
          show,
          user,
          seats,
          totalAmount,
          bookingReference,
        };
      },
      {
        ...(isPostgres ? { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } : {}),
        timeout: 20000,
      }
    );

    // Generate QR Code with booking details
    const qrPayload = {
      bookingReference: bookingResult.bookingReference,
      showId: bookingResult.show.id,
      showTitle: bookingResult.show.title,
      seats: bookingResult.seats.map((s) => s.seatCode),
      customerName: bookingResult.user.name,
      timestamp: bookingResult.booking.createdAt.toISOString(),
    };

    const qrCodeDataUrl = await generateTicketQRCode(qrPayload);

    // Save QR code to booking
    await prisma.booking.update({
      where: { id: bookingResult.booking.id },
      data: { qrCodeDataUrl },
    });

    // Send confirmation email
    setTimeout(async () => {
      try {
        await emailService.sendTicketConfirmation({
          toEmail: bookingResult.user.email,
          customerName: bookingResult.user.name,
          bookingReference: bookingResult.bookingReference,
          showTitle: bookingResult.show.title,
          showTime: new Date(bookingResult.show.startTime).toLocaleString(),
          venueName: bookingResult.show.venue.name,
          venueAddress: bookingResult.show.venue.address,
          seats: bookingResult.seats.map((s) => s.seatCode),
          totalAmount: bookingResult.totalAmount,
          qrCodeDataUrl,
        });
      } catch (emailErr) {
        console.error('Error sending confirmation email:', emailErr);
      }
    }, 0);

    // Broadcast seat status update (permanently BOOKED) to all connected clients
    socketManager.broadcastSeatUpdate(
      bookingResult.show.id,
      bookingResult.seats.map((s) => ({
        id: s.id,
        seatCode: s.seatCode,
        status: 'BOOKED',
        heldByUserId: null,
        holdExpiresAt: null,
        category: s.category,
      }))
    );

    return {
      bookingId: bookingResult.booking.id,
      bookingReference: bookingResult.bookingReference,
      status: 'CONFIRMED',
      show: {
        id: bookingResult.show.id,
        title: bookingResult.show.title,
        startTime: bookingResult.show.startTime,
        venueName: bookingResult.show.venue.name,
      },
      seats: bookingResult.seats.map((s) => ({
        id: s.id,
        seatCode: s.seatCode,
        category: s.category,
        price: s.price,
      })),
      totalAmount: bookingResult.totalAmount,
      qrCodeDataUrl,
      createdAt: bookingResult.booking.createdAt,
    };
  }

  /**
   * Cancel a confirmed booking and trigger waitlist auto-offers
   */
  async cancelBooking(bookingId: string, userId: string, userRole: string) {
    const isPostgres = process.env.DATABASE_URL?.startsWith('postgres');

    const cancelResult = await prisma.$transaction(
      async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: {
            bookingSeats: {
              include: { showSeat: true },
            },
            show: { include: { venue: true } },
            user: true,
          },
        });

        if (!booking) {
          throw { statusCode: 404, message: 'Booking not found' };
        }

        if (booking.status === 'CANCELLED') {
          throw { statusCode: 400, message: 'Booking is already cancelled' };
        }

        // Only booking owner or admin/organiser can cancel
        if (booking.userId !== userId && userRole !== 'ADMIN' && userRole !== 'ORGANISER') {
          throw { statusCode: 403, message: 'Forbidden: You cannot cancel another user’s booking' };
        }

        // Mark booking cancelled and refund payment
        await tx.booking.update({
          where: { id: bookingId },
          data: {
            status: 'CANCELLED',
            paymentStatus: 'REFUNDED',
          },
        });

        await tx.payment.updateMany({
          where: { bookingId },
          data: { status: 'REFUNDED' },
        });

        const releasedSeats: Array<{
          id: string;
          seatCode: string;
          category: string;
          status: string;
        }> = [];

        // For each seat in the booking, trigger waitlist FIFO handover
        for (const bSeat of booking.bookingSeats) {
          const seat = bSeat.showSeat;
          const waitlistResult = await waitlistService.handleSeatCancellation(
            tx,
            booking.showId,
            seat.category as any,
            seat.id
          );

          if (waitlistResult) {
            releasedSeats.push({
              id: seat.id,
              seatCode: seat.seatCode,
              category: seat.category,
              status: 'OFFERED',
            });
          } else {
            releasedSeats.push({
              id: seat.id,
              seatCode: seat.seatCode,
              category: seat.category,
              status: 'AVAILABLE',
            });
          }
        }

        return {
          booking,
          releasedSeats,
        };
      },
      {
        ...(isPostgres ? { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } : {}),
        timeout: 20000,
      }
    );

    // Broadcast updated seat states to all active viewers on the show
    socketManager.broadcastSeatUpdate(
      cancelResult.booking.showId,
      cancelResult.releasedSeats.map((s) => ({
        id: s.id,
        seatCode: s.seatCode,
        status: s.status,
        category: s.category,
      }))
    );

    return {
      message: 'Booking cancelled successfully. Refund initiated.',
      bookingId,
      releasedSeats: cancelResult.releasedSeats,
    };
  }

  /**
   * Get all bookings for a user
   */
  async getUserBookings(userId: string) {
    return prisma.booking.findMany({
      where: { userId },
      include: {
        show: {
          include: { venue: true },
        },
        bookingSeats: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get single booking by ID or reference
   */
  async getBookingById(bookingId: string, userId?: string) {
    const booking = await prisma.booking.findFirst({
      where: {
        OR: [{ id: bookingId }, { bookingReference: bookingId }],
        ...(userId ? { userId } : {}),
      },
      include: {
        show: {
          include: { venue: true },
        },
        bookingSeats: true,
        user: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (!booking) {
      throw { statusCode: 404, message: 'Booking not found' };
    }

    return booking;
  }
}

export const bookingService = new BookingService();
