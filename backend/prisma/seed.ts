import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing records in correct relation order
  await prisma.payment.deleteMany();
  await prisma.bookingSeat.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.waitlistEntry.deleteMany();
  await prisma.showSeat.deleteMany();
  await prisma.show.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.venue.deleteMany();
  await prisma.user.deleteMany();

  console.log('🧹 Cleaned existing database records');

  // 2. Create Users
  const salt = await bcrypt.genSalt(10);
  const adminPasswordHash = await bcrypt.hash('admin123', salt);
  const organiserPasswordHash = await bcrypt.hash('organiser123', salt);
  const customerPasswordHash = await bcrypt.hash('customer123', salt);

  const admin = await prisma.user.create({
    data: {
      email: 'admin@tickets.com',
      passwordHash: adminPasswordHash,
      name: 'System Admin',
      role: 'ADMIN' as any,
    },
  });

  const organiser = await prisma.user.create({
    data: {
      email: 'organiser@tickets.com',
      passwordHash: organiserPasswordHash,
      name: 'Apex Entertainment Events',
      role: 'ORGANISER' as any,
    },
  });

  const customer1 = await prisma.user.create({
    data: {
      email: 'john.doe@gmail.com',
      passwordHash: customerPasswordHash,
      name: 'John Doe',
      role: 'CUSTOMER' as any,
    },
  });

  const customer2 = await prisma.user.create({
    data: {
      email: 'jane.smith@gmail.com',
      passwordHash: customerPasswordHash,
      name: 'Jane Smith',
      role: 'CUSTOMER' as any,
    },
  });

  const customer3 = await prisma.user.create({
    data: {
      email: 'alex.jones@gmail.com',
      passwordHash: customerPasswordHash,
      name: 'Alex Jones',
      role: 'CUSTOMER' as any,
    },
  });

  console.log('👤 Created demo users (Admin, Organiser, 3 Customers)');

  // 3. Create Venues and Physical Seat Layouts
  const venue1 = await prisma.venue.create({
    data: {
      name: 'Grand Cinema Palace (Screen 1)',
      address: '742 Evergreen Terrace',
      city: 'Metropolis',
      totalRows: 6, // Rows A to F
      totalColumns: 10, // 10 seats per row = 60 seats
    },
  });

  const venue2 = await prisma.venue.create({
    data: {
      name: 'Starlight Arena (Concert Hall)',
      address: '100 Symphony Way',
      city: 'San Francisco',
      totalRows: 8, // Rows A to H
      totalColumns: 12, // 12 seats per row = 96 seats
    },
  });

  // Populate physical seats for Venue 1 (Grand Cinema)
  const rows1 = ['A', 'B', 'C', 'D', 'E', 'F'];
  for (let r = 0; r < rows1.length; r++) {
    const rowLabel = rows1[r];
    let cat = 'STANDARD';
    if (r < 2) cat = 'VIP'; // Rows A, B
    else if (r < 4) cat = 'PREMIUM'; // Rows C, D
    else cat = 'STANDARD'; // Rows E, F

    for (let c = 1; c <= 10; c++) {
      await prisma.seat.create({
        data: {
          venueId: venue1.id,
          rowLabel,
          seatNumber: c,
          seatCode: `${rowLabel}-${c}`,
          category: cat as any,
          xPos: c,
          yPos: r + 1,
        },
      });
    }
  }

  // Populate physical seats for Venue 2 (Starlight Arena)
  const rows2 = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  for (let r = 0; r < rows2.length; r++) {
    const rowLabel = rows2[r];
    let cat = 'STANDARD';
    if (r < 2) cat = 'VIP';
    else if (r < 5) cat = 'PREMIUM';
    else cat = 'STANDARD';

    for (let c = 1; c <= 12; c++) {
      await prisma.seat.create({
        data: {
          venueId: venue2.id,
          rowLabel,
          seatNumber: c,
          seatCode: `${rowLabel}-${c}`,
          category: cat as any,
          xPos: c,
          yPos: r + 1,
        },
      });
    }
  }

  console.log('🏛️ Created 2 Venues with full seat layouts');

  // 4. Create Shows
  const venue1Seats = await prisma.seat.findMany({ where: { venueId: venue1.id } });
  const venue2Seats = await prisma.seat.findMany({ where: { venueId: venue2.id } });

  const show1Date = new Date();
  show1Date.setDate(show1Date.getDate() + 1);
  show1Date.setHours(19, 30, 0, 0);

  const show1EndDate = new Date(show1Date);
  show1EndDate.setHours(22, 30, 0, 0);

  const show1Pricing: Record<string, number> = { VIP: 35.0, PREMIUM: 25.0, STANDARD: 18.0 };

  const show1 = await prisma.show.create({
    data: {
      title: 'Oppenheimer: 70mm IMAX Special',
      description: 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb. Special 70mm analog film screening.',
      type: 'MOVIE' as any,
      posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
      venueId: venue1.id,
      organiserId: organiser.id,
      startTime: show1Date,
      endTime: show1EndDate,
      categoryPricing: JSON.stringify(show1Pricing),
      status: 'PUBLISHED' as any,
    },
  });

  // Instantiate ShowSeats for Show 1
  for (const seat of venue1Seats) {
    const price = show1Pricing[seat.category] || 20.0;
    await prisma.showSeat.create({
      data: {
        showId: show1.id,
        seatId: seat.id,
        seatCode: seat.seatCode,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        category: seat.category as any,
        price,
        status: 'AVAILABLE' as any,
      },
    });
  }

  // Show 2: Concert
  const show2Date = new Date();
  show2Date.setDate(show2Date.getDate() + 5);
  show2Date.setHours(20, 0, 0, 0);
  const show2EndDate = new Date(show2Date);
  show2EndDate.setHours(23, 0, 0, 0);

  const show2Pricing: Record<string, number> = { VIP: 150.0, PREMIUM: 95.0, STANDARD: 60.0 };

  const show2 = await prisma.show.create({
    data: {
      title: 'Coldplay: Music of the Spheres World Tour',
      description: 'Experience the spectacular live concert featuring immersive visuals, LED wristbands, and timeless anthems.',
      type: 'CONCERT' as any,
      posterUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&q=80',
      venueId: venue2.id,
      organiserId: organiser.id,
      startTime: show2Date,
      endTime: show2EndDate,
      categoryPricing: JSON.stringify(show2Pricing),
      status: 'PUBLISHED' as any,
    },
  });

  for (const seat of venue2Seats) {
    const price = show2Pricing[seat.category] || 80.0;
    await prisma.showSeat.create({
      data: {
        showId: show2.id,
        seatId: seat.id,
        seatCode: seat.seatCode,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        category: seat.category as any,
        price,
        status: 'AVAILABLE' as any,
      },
    });
  }

  // Show 3: Movie
  const show3Date = new Date();
  show3Date.setDate(show3Date.getDate() + 3);
  show3Date.setHours(18, 0, 0, 0);
  const show3EndDate = new Date(show3Date);
  show3EndDate.setHours(21, 0, 0, 0);

  const show3Pricing: Record<string, number> = { VIP: 28.0, PREMIUM: 22.0, STANDARD: 15.0 };

  const show3 = await prisma.show.create({
    data: {
      title: 'Interstellar: 10th Anniversary IMAX Screening',
      description: 'When Earth becomes uninhabitable in the future, a farmer and ex-NASA pilot is tasked with piloting a spacecraft to find a new planet.',
      type: 'MOVIE' as any,
      posterUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
      venueId: venue1.id,
      organiserId: organiser.id,
      startTime: show3Date,
      endTime: show3EndDate,
      categoryPricing: JSON.stringify(show3Pricing),
      status: 'PUBLISHED' as any,
    },
  });

  for (const seat of venue1Seats) {
    const price = show3Pricing[seat.category] || 18.0;
    await prisma.showSeat.create({
      data: {
        showId: show3.id,
        seatId: seat.id,
        seatCode: seat.seatCode,
        rowLabel: seat.rowLabel,
        seatNumber: seat.seatNumber,
        category: seat.category as any,
        price,
        status: 'AVAILABLE' as any,
      },
    });
  }

  console.log('🎬 Created 3 Shows (Oppenheimer, Coldplay, Interstellar) with all seats instantiated');
  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
