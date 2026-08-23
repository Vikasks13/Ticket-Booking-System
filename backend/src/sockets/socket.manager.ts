import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { SOCKET_EVENTS } from '../constants/index.js';

class SocketManager {
  private io: Server | null = null;

  initialize(httpServer: HttpServer, clientUrl: string) {
    this.io = new Server(httpServer, {
      cors: {
        origin: '*', // Allow all origins for flexible dev & deployed frontend
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 30000,
      pingInterval: 10000,
    });

    this.io.on('connection', (socket: Socket) => {
      // console.log(`[Socket.IO] Client connected: ${socket.id}`);

      // Client joins a specific show's real-time room
      socket.on(SOCKET_EVENTS.JOIN_SHOW, (showId: string) => {
        if (showId) {
          const room = `show:${showId}`;
          socket.join(room);
          // console.log(`[Socket.IO] Socket ${socket.id} joined room: ${room}`);
        }
      });

      // Client leaves show room
      socket.on(SOCKET_EVENTS.LEAVE_SHOW, (showId: string) => {
        if (showId) {
          const room = `show:${showId}`;
          socket.leave(room);
          // console.log(`[Socket.IO] Socket ${socket.id} left room: ${room}`);
        }
      });

      // Client joins user-specific notification channel
      socket.on('join:user', (userId: string) => {
        if (userId) {
          socket.join(`user:${userId}`);
        }
      });

      socket.on('disconnect', () => {
        // console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
      });
    });

    console.log('[Socket.IO] Real-time manager initialized');
  }

  // Broadcast seat updates to everyone viewing a specific show
  broadcastSeatUpdate(showId: string, seats: Array<{
    id: string;
    seatCode: string;
    status: string;
    heldByUserId?: string | null;
    holdExpiresAt?: Date | null;
    category?: string;
  }>) {
    if (!this.io) return;
    this.io.to(`show:${showId}`).emit(SOCKET_EVENTS.SEATS_UPDATED, {
      showId,
      seats,
      timestamp: new Date().toISOString(),
    });
  }

  // Notify user that their hold expired
  broadcastHoldExpired(showId: string, seatIds: string[], userId?: string | null) {
    if (!this.io) return;
    this.io.to(`show:${showId}`).emit(SOCKET_EVENTS.HOLD_EXPIRED, {
      showId,
      seatIds,
      userId,
      timestamp: new Date().toISOString(),
    });

    if (userId) {
      this.io.to(`user:${userId}`).emit(SOCKET_EVENTS.HOLD_EXPIRED, {
        showId,
        seatIds,
      });
    }
  }

  // Direct notification to a user when a waitlist offer is ready
  broadcastWaitlistOffer(userId: string, offer: any) {
    if (!this.io) return;
    this.io.to(`user:${userId}`).emit(SOCKET_EVENTS.WAITLIST_OFFER_READY, offer);
  }
}

export const socketManager = new SocketManager();
