import { prisma } from '../utils/prisma.js';
import { config } from '../config/index.js';
import { socketManager } from '../sockets/socket.manager.js';
import { waitlistService } from '../services/waitlist.service.js';

export class ExpiryWorker {
  private timer: NodeJS.Timeout | null = null;
  private isRunning: boolean = false;

  start() {
    if (this.timer) return;
    const intervalMs = config.seatHold.sweeperIntervalSeconds * 1000;
    console.log(`[Expiry Worker] Starting background hold & offer sweeper (interval: ${config.seatHold.sweeperIntervalSeconds}s)`);

    this.timer = setInterval(() => {
      this.sweep().catch((err) => {
        console.error('[Expiry Worker] Error during sweep cycle:', err);
      });
    }, intervalMs);

    // Initial immediate run
    this.sweep().catch((err) => console.error('[Expiry Worker] Initial sweep error:', err));
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log('[Expiry Worker] Background sweeper stopped');
    }
  }

  async sweep() {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      const now = new Date();

      // 1. SWEEP EXPIRED REGULAR HOLDS (status = 'HELD' and holdExpiresAt <= NOW())
      const expiredHolds = await prisma.showSeat.findMany({
        where: {
          status: 'HELD',
          holdExpiresAt: { lte: now },
        },
      });

      if (expiredHolds.length > 0) {
        console.log(`[Expiry Worker] Found ${expiredHolds.length} expired seat hold(s). Releasing...`);

        for (const seat of expiredHolds) {
          await prisma.$transaction(async (tx) => {
            // Re-verify seat is still HELD and expired
            const current = await tx.showSeat.findUnique({
              where: { id: seat.id },
            });

            if (!current || current.status !== 'HELD' || !current.holdExpiresAt || current.holdExpiresAt > now) {
              return;
            }

            // Check if there is a waitlist for this show and category
            const waitlistResult = await waitlistService.handleSeatCancellation(
              tx,
              seat.showId,
              seat.category,
              seat.id
            );

            if (waitlistResult) {
              console.log(`[Expiry Worker] Expired hold on seat ${seat.seatCode} re-assigned to waitlist customer ${waitlistResult.offeredToUserId}`);
              socketManager.broadcastSeatUpdate(seat.showId, [
                {
                  id: seat.id,
                  seatCode: seat.seatCode,
                  status: 'OFFERED',
                  category: seat.category,
                },
              ]);
            } else {
              socketManager.broadcastSeatUpdate(seat.showId, [
                {
                  id: seat.id,
                  seatCode: seat.seatCode,
                  status: 'AVAILABLE',
                  category: seat.category,
                },
              ]);
            }

            // Notify original holder
            if (seat.heldByUserId) {
              socketManager.broadcastHoldExpired(seat.showId, [seat.id], seat.heldByUserId);
            }
          });
        }
      }

      // 2. SWEEP EXPIRED WAITLIST OFFERS (status = 'OFFERED' and offerExpiresAt <= NOW())
      const expiredWaitlistEntries = await prisma.waitlistEntry.findMany({
        where: {
          status: 'OFFERED',
          offerExpiresAt: { lte: now },
        },
      });

      if (expiredWaitlistEntries.length > 0) {
        console.log(`[Expiry Worker] Found ${expiredWaitlistEntries.length} expired waitlist offer(s). Cascading to next customer...`);

        for (const entry of expiredWaitlistEntries) {
          await prisma.$transaction(async (tx) => {
            const current = await tx.waitlistEntry.findUnique({
              where: { id: entry.id },
            });

            if (!current || current.status !== 'OFFERED' || !current.offerExpiresAt || current.offerExpiresAt > now) {
              return;
            }

            // Mark this offer expired
            await tx.waitlistEntry.update({
              where: { id: entry.id },
              data: { status: 'EXPIRED' },
            });

            if (entry.offeredShowSeatId) {
              // Re-assign to next person in FIFO queue
              const cascadeResult = await waitlistService.handleSeatCancellation(
                tx,
                entry.showId,
                entry.category,
                entry.offeredShowSeatId
              );

              if (cascadeResult) {
                console.log(`[Expiry Worker] Cascaded seat offer to next waitlist user: ${cascadeResult.offeredToUserId}`);
                socketManager.broadcastSeatUpdate(entry.showId, [
                  {
                    id: entry.offeredShowSeatId,
                    seatCode: cascadeResult.seat.seatCode,
                    status: 'OFFERED',
                    category: entry.category,
                  },
                ]);
              } else {
                console.log(`[Expiry Worker] Waitlist empty for show ${entry.showId} category ${entry.category}. Seat returned to AVAILABLE.`);
                socketManager.broadcastSeatUpdate(entry.showId, [
                  {
                    id: entry.offeredShowSeatId,
                    seatCode: '',
                    status: 'AVAILABLE',
                    category: entry.category,
                  },
                ]);
              }
            }
          });
        }
      }
    } catch (err) {
      console.error('[Expiry Worker] Error running sweep:', err);
    } finally {
      this.isRunning = false;
    }
  }
}

export const expiryWorker = new ExpiryWorker();
