import { Prisma } from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { config } from '../config/index.js';
import { socketManager } from '../sockets/socket.manager.js';

export interface HoldResult {
  seats: Array<{
    id: string;
    seatCode: string;
    category: string;
    price: number;
    status: string;
    holdExpiresAt: Date | null;
  }>;
  expiresAt: Date;
  ttlSeconds: number;
}

export class SeatHoldService {
  /**
   * Concurrency-safe seat holding with database transactional locking
   */
  async holdSeats(
    showId: string,
    seatIds: string[],
    userId: string,
    customTtlMinutes?: number
  ): Promise<HoldResult> {
    if (!seatIds || seatIds.length === 0) {
      throw { statusCode: 400, message: 'No seats specified for holding' };
    }

    const ttlMinutes = customTtlMinutes || config.seatHold.ttlMinutes;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMinutes * 60 * 1000);

    const isPostgres = process.env.DATABASE_URL?.startsWith('postgres');

    // Execute within a strict database transaction
    const result = await prisma.$transaction(
      async (tx) => {
        // 1. Fetch show details
        const show = await tx.show.findUnique({
          where: { id: showId },
        });

        if (!show) {
          throw { statusCode: 404, message: 'Show not found' };
        }

        if (show.status !== 'PUBLISHED') {
          throw { statusCode: 400, message: `Cannot book seats for a ${show.status.toLowerCase()} show` };
        }

        // 2. Pessimistic Row Lock (PostgreSQL)
        if (isPostgres) {
          try {
            await tx.$queryRaw`
              SELECT id FROM "show_seats"
              WHERE id IN (${Prisma.join(seatIds)}) AND "showId" = ${showId}
              FOR UPDATE
            `;
          } catch (rawErr) {
            console.warn('[SeatHoldService] Raw lock warning:', rawErr);
          }
        }

        // 3. Fetch current states of the requested seats
        const seats = await tx.showSeat.findMany({
          where: {
            id: { in: seatIds },
            showId,
          },
        });

        if (seats.length !== seatIds.length) {
          throw { statusCode: 404, message: 'One or more requested seats do not exist for this show' };
        }

        // 4. Verify each seat availability
        for (const seat of seats) {
          if (seat.status === 'BOOKED') {
            throw {
              statusCode: 409,
              message: `Seat ${seat.seatCode} is already booked`,
            };
          }

          if (seat.status === 'HELD') {
            const isExpired = seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now;
            const isHeldBySameUser = seat.heldByUserId === userId;

            // If held by another user and not expired, conflict!
            if (!isExpired && !isHeldBySameUser) {
              throw {
                statusCode: 409,
                message: `Seat ${seat.seatCode} is currently held by another customer`,
              };
            }
          }

          if (seat.status === 'OFFERED') {
            const isExpired = seat.holdExpiresAt && new Date(seat.holdExpiresAt) <= now;
            const isOfferedToSameUser = seat.heldByUserId === userId;

            if (!isExpired && !isOfferedToSameUser) {
              throw {
                statusCode: 409,
                message: `Seat ${seat.seatCode} is currently offered to a waitlisted customer`,
              };
            }
          }
        }

        // 5. Update all target seats to HELD
        await tx.showSeat.updateMany({
          where: {
            id: { in: seatIds },
            showId,
          },
          data: {
            status: 'HELD',
            heldByUserId: userId,
            holdExpiresAt: expiresAt,
            version: { increment: 1 },
          },
        });

        // 6. Retrieve the updated seats
        const updatedSeats = await tx.showSeat.findMany({
          where: { id: { in: seatIds }, showId },
        });

        return updatedSeats;
      },
      {
        ...(isPostgres ? { isolationLevel: Prisma.TransactionIsolationLevel.Serializable } : {}),
        timeout: 20000,
      }
    );

    // Broadcast seat status update to all connected clients via Socket.IO
    socketManager.broadcastSeatUpdate(
      showId,
      result.map((s) => ({
        id: s.id,
        seatCode: s.seatCode,
        status: 'HELD',
        heldByUserId: s.heldByUserId,
        holdExpiresAt: s.holdExpiresAt,
        category: s.category,
      }))
    );

    return {
      seats: result.map((s) => ({
        id: s.id,
        seatCode: s.seatCode,
        category: s.category,
        price: s.price,
        status: s.status,
        holdExpiresAt: s.holdExpiresAt,
      })),
      expiresAt,
      ttlSeconds: Math.floor((expiresAt.getTime() - now.getTime()) / 1000),
    };
  }

  /**
   * Release held seats manually (e.g. user unselects or navigates away)
   */
  async releaseSeats(showId: string, seatIds: string[], userId: string) {
    const releasedSeats = await prisma.$transaction(async (tx) => {
      const seats = await tx.showSeat.findMany({
        where: {
          id: { in: seatIds },
          showId,
          heldByUserId: userId,
          status: 'HELD',
        },
      });

      if (seats.length === 0) {
        return [];
      }

      const releaseIds = seats.map((s) => s.id);

      await tx.showSeat.updateMany({
        where: { id: { in: releaseIds } },
        data: {
          status: 'AVAILABLE',
          heldByUserId: null,
          holdExpiresAt: null,
          version: { increment: 1 },
        },
      });

      return tx.showSeat.findMany({
        where: { id: { in: releaseIds } },
      });
    });

    if (releasedSeats.length > 0) {
      socketManager.broadcastSeatUpdate(
        showId,
        releasedSeats.map((s) => ({
          id: s.id,
          seatCode: s.seatCode,
          status: 'AVAILABLE',
          heldByUserId: null,
          holdExpiresAt: null,
          category: s.category,
        }))
      );
    }

    return releasedSeats;
  }
}

export const seatHoldService = new SeatHoldService();
