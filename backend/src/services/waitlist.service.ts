import { Prisma, SeatCategory } from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { config } from '../config/index.js';
import { generateOfferToken } from '../utils/reference.js';
import { emailService } from './email.service.js';
import { socketManager } from '../sockets/socket.manager.js';

export class WaitlistService {
  /**
   * Join waitlist for a specific show and seat category
   */
  async joinWaitlist(showId: string, category: SeatCategory, userId: string) {
    const show = await prisma.show.findUnique({
      where: { id: showId },
      include: { venue: true },
    });

    if (!show) {
      throw { statusCode: 404, message: 'Show not found' };
    }

    if (show.status !== 'PUBLISHED') {
      throw { statusCode: 400, message: 'Show is not available for bookings' };
    }

    // Check if user is already waiting in this category
    const existing = await prisma.waitlistEntry.findFirst({
      where: {
        showId,
        category,
        userId,
        status: { in: ['WAITING', 'OFFERED'] },
      },
    });

    if (existing) {
      if (existing.status === 'OFFERED') {
        return {
          id: existing.id,
          showId,
          category,
          status: 'OFFERED',
          offerToken: existing.offerToken,
          offerExpiresAt: existing.offerExpiresAt,
          message: 'You already have an active offer for this category! Check your email or offer page.',
        };
      }
      throw {
        statusCode: 400,
        message: 'You are already in the waitlist for this seat category',
      };
    }

    // Count existing waiting entries to determine position
    const waitingCount = await prisma.waitlistEntry.count({
      where: {
        showId,
        category,
        status: 'WAITING',
      },
    });

    const entry = await prisma.waitlistEntry.create({
      data: {
        showId,
        category,
        userId,
        status: 'WAITING',
        priority: waitingCount + 1,
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return {
      id: entry.id,
      showId: entry.showId,
      category: entry.category,
      position: waitingCount + 1,
      status: entry.status,
      createdAt: entry.createdAt,
    };
  }

  /**
   * Handle seat release / cancellation: auto-assign to next person in FIFO queue
   */
  async handleSeatCancellation(
    tx: Prisma.TransactionClient,
    showId: string,
    category: SeatCategory,
    freedSeatId: string
  ) {
    const now = new Date();
    const offerTtlMinutes = config.seatHold.waitlistOfferTtlMinutes;
    const offerExpiresAt = new Date(now.getTime() + offerTtlMinutes * 60 * 1000);

    // Try row locking the next waiting user in FIFO queue
    const nextInLine = await tx.waitlistEntry.findFirst({
      where: {
        showId,
        category,
        status: 'WAITING',
      },
      orderBy: [{ priority: 'asc' }, { createdAt: 'asc' }],
      include: {
        user: true,
        show: { include: { venue: true } },
      },
    });

    if (!nextInLine) {
      // No one waiting, return seat to AVAILABLE
      await tx.showSeat.update({
        where: { id: freedSeatId },
        data: {
          status: 'AVAILABLE',
          heldByUserId: null,
          holdExpiresAt: null,
          version: { increment: 1 },
        },
      });
      return null;
    }

    // Generate unique claim token
    const offerToken = generateOfferToken();

    // Place seat in OFFERED status tied to this waitlist customer
    const updatedSeat = await tx.showSeat.update({
      where: { id: freedSeatId },
      data: {
        status: 'OFFERED',
        heldByUserId: nextInLine.userId,
        holdExpiresAt: offerExpiresAt,
        version: { increment: 1 },
      },
    });

    // Update waitlist entry to OFFERED
    await tx.waitlistEntry.update({
      where: { id: nextInLine.id },
      data: {
        status: 'OFFERED',
        offeredShowSeatId: freedSeatId,
        offerExpiresAt,
        offerToken,
      },
    });

    // Construct claim URL
    const claimUrl = `${config.clientUrl}/waitlist-offer/${offerToken}`;

    // Send email notification (non-blocking for the transaction)
    setTimeout(async () => {
      try {
        await emailService.sendWaitlistOffer({
          toEmail: nextInLine.user.email,
          customerName: nextInLine.user.name,
          showTitle: nextInLine.show.title,
          showTime: new Date(nextInLine.show.startTime).toLocaleString(),
          venueName: nextInLine.show.venue.name,
          category: nextInLine.category,
          seatCode: updatedSeat.seatCode,
          price: updatedSeat.price,
          offerExpiresAt,
          offerToken,
          claimUrl,
        });

        // Push real-time notification
        socketManager.broadcastWaitlistOffer(nextInLine.userId, {
          waitlistEntryId: nextInLine.id,
          showId,
          showTitle: nextInLine.show.title,
          category: nextInLine.category,
          seatCode: updatedSeat.seatCode,
          offerExpiresAt,
          offerToken,
          claimUrl,
        });
      } catch (err) {
        console.error('Error dispatching waitlist offer notification:', err);
      }
    }, 0);

    return {
      offeredToUserId: nextInLine.userId,
      offerToken,
      offerExpiresAt,
      seat: updatedSeat,
    };
  }

  /**
   * Claim and verify a time-limited waitlist offer via token
   */
  async getOfferByToken(offerToken: string) {
    const entry = await prisma.waitlistEntry.findUnique({
      where: { offerToken },
      include: {
        user: { select: { id: true, name: true, email: true } },
        show: { include: { venue: true } },
        offeredShowSeat: true,
      },
    });

    if (!entry) {
      throw { statusCode: 404, message: 'Invalid waitlist offer link' };
    }

    if (entry.status === 'ACCEPTED') {
      throw { statusCode: 400, message: 'This offer has already been completed and booked.' };
    }

    if (entry.status !== 'OFFERED' || !entry.offerExpiresAt) {
      throw { statusCode: 410, message: 'This waitlist offer is no longer valid.' };
    }

    const now = new Date();
    if (new Date(entry.offerExpiresAt) <= now) {
      // Has expired! Trigger on-demand cascade
      await this.expireSingleOffer(entry.id);
      throw { statusCode: 410, message: 'This waitlist offer has expired and was passed to the next customer.' };
    }

    return {
      waitlistEntryId: entry.id,
      showId: entry.showId,
      showTitle: entry.show.title,
      showTime: entry.show.startTime,
      venueName: entry.show.venue.name,
      category: entry.category,
      seat: entry.offeredShowSeat,
      offerExpiresAt: entry.offerExpiresAt,
      customer: entry.user,
      secondsRemaining: Math.floor((new Date(entry.offerExpiresAt).getTime() - now.getTime()) / 1000),
    };
  }

  /**
   * Expire an offer on demand and pass to next waiting customer
   */
  async expireSingleOffer(waitlistEntryId: string) {
    return prisma.$transaction(async (tx) => {
      const entry = await tx.waitlistEntry.findUnique({
        where: { id: waitlistEntryId },
      });

      if (!entry || entry.status !== 'OFFERED' || !entry.offeredShowSeatId) {
        return;
      }

      // Mark expired
      await tx.waitlistEntry.update({
        where: { id: entry.id },
        data: { status: 'EXPIRED' },
      });

      // Trigger cascade to next in line
      await this.handleSeatCancellation(tx, entry.showId, entry.category, entry.offeredShowSeatId);
    });
  }

  /**
   * Get user's waitlist positions across shows
   */
  async getUserWaitlists(userId: string) {
    return prisma.waitlistEntry.findMany({
      where: { userId },
      include: {
        show: {
          include: { venue: true },
        },
        offeredShowSeat: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}

export const waitlistService = new WaitlistService();
