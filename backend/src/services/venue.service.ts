import { SeatCategory } from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { CreateVenuePayload } from '../types/index.js';

export class VenueService {
  async getAllVenues() {
    return prisma.venue.findMany({
      include: {
        _count: {
          select: { seats: true, shows: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getVenueById(id: string) {
    const venue = await prisma.venue.findUnique({
      where: { id },
      include: {
        seats: {
          orderBy: [{ rowLabel: 'asc' }, { seatNumber: 'asc' }],
        },
      },
    });

    if (!venue) {
      throw { statusCode: 404, message: 'Venue not found' };
    }

    return venue;
  }

  async createVenue(payload: CreateVenuePayload) {
    const { name, address, city, totalRows, totalColumns, seatLayoutConfig } = payload;

    const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const effectiveRows = Math.min(totalRows, 26);

    const venue = await prisma.$transaction(async (tx) => {
      const newVenue = await tx.venue.create({
        data: {
          name,
          address,
          city,
          totalRows: effectiveRows,
          totalColumns,
          seatLayoutConfig: seatLayoutConfig ? JSON.stringify(seatLayoutConfig) : null,
        },
      });

      // Generate physical seat template for this venue
      const seatsData: Array<{
        venueId: string;
        rowLabel: string;
        seatNumber: number;
        seatCode: string;
        category: SeatCategory;
        xPos: number;
        yPos: number;
      }> = [];

      for (let r = 0; r < effectiveRows; r++) {
        const rowLabel = rowLetters[r];
        let category: SeatCategory = 'STANDARD';

        // Categorize rows: Front 2 rows VIP, next 3 rows PREMIUM, rest STANDARD
        if (r < 2) {
          category = 'VIP';
        } else if (r < 5) {
          category = 'PREMIUM';
        } else {
          category = 'STANDARD';
        }

        for (let c = 1; c <= totalColumns; c++) {
          seatsData.push({
            venueId: newVenue.id,
            rowLabel,
            seatNumber: c,
            seatCode: `${rowLabel}-${c}`,
            category,
            xPos: c,
            yPos: r + 1,
          });
        }
      }

      for (const seat of seatsData) {
        await tx.seat.create({
          data: seat,
        });
      }

      return newVenue;
    });

    return this.getVenueById(venue.id);
  }
}

export const venueService = new VenueService();
