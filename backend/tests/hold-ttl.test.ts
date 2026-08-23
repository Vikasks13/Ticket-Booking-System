import { prisma } from '../src/utils/prisma.js';
import { seatHoldService } from '../src/services/seat-hold.service.js';
import { expiryWorker } from '../src/workers/expiry.worker.js';

async function runHoldTtlTest() {
  console.log('\n=============================================================');
  console.log('⏳ RUNNING SEAT HOLD TTL AUTO-RELEASE TEST');
  console.log('=============================================================\n');

  // Find demo users
  const users = await prisma.user.findMany({
    where: { role: 'CUSTOMER' },
    take: 2,
  });

  if (users.length < 2) {
    console.error('❌ Need at least 2 demo users.');
    process.exit(1);
  }

  const userA = users[0].id;
  const userB = users[1].id;

  // Find a show and available seat
  const show = await prisma.show.findFirst({
    where: { status: 'PUBLISHED' },
    include: { showSeats: { where: { status: 'AVAILABLE' }, take: 1 } },
  });

  if (!show || show.showSeats.length === 0) {
    console.error('❌ No available seats found.');
    process.exit(1);
  }

  const seat = show.showSeats[0];

  console.log(`🎯 Testing with Seat ${seat.seatCode} on Show "${show.title}"`);

  // Step 1: User A holds the seat with a 2-second TTL
  console.log(`1️⃣ User A holds seat ${seat.seatCode} with a 2-second TTL...`);
  await seatHoldService.holdSeats(show.id, [seat.id], userA, 2 / 60);

  const seatAfterHold = await prisma.showSeat.findUnique({ where: { id: seat.id } });
  console.log(`   Seat status: ${seatAfterHold?.status}, Held by: ${seatAfterHold?.heldByUserId}`);

  if (seatAfterHold?.status !== 'HELD' || seatAfterHold.heldByUserId !== userA) {
    console.error('❌ Hold failed to set status properly');
    process.exit(1);
  }

  // Step 2: User B tries to hold immediately (Should be rejected with 409 Conflict)
  console.log(`2️⃣ User B attempts to hold seat ${seat.seatCode} while still active...`);
  try {
    await seatHoldService.holdSeats(show.id, [seat.id], userB, 5);
    console.error('❌ Error: User B was able to hold active seat!');
    process.exit(1);
  } catch (err: any) {
    console.log(`   ✅ Correctly rejected with 409: ${err.message}`);
  }

  // Step 3: Wait 3.5 seconds for TTL to expire
  console.log(`3️⃣ Waiting 3.5 seconds for TTL to expire...`);
  await new Promise((resolve) => setTimeout(resolve, 3500));

  // Step 4: Run background sweeper
  console.log(`4️⃣ Running background Expiry Worker sweep...`);
  await expiryWorker.sweep();

  const seatAfterSweep = await prisma.showSeat.findUnique({ where: { id: seat.id } });
  console.log(`   Seat status after sweep: ${seatAfterSweep?.status}, Held by: ${seatAfterSweep?.heldByUserId}`);

  if (seatAfterSweep?.status !== 'AVAILABLE') {
    console.error(`❌ Seat status expected 'AVAILABLE' but got '${seatAfterSweep?.status}'`);
    process.exit(1);
  }

  // Step 5: User B can now acquire the seat
  console.log(`5️⃣ User B now attempts to hold seat ${seat.seatCode}...`);
  const userBHold = await seatHoldService.holdSeats(show.id, [seat.id], userB, 5);
  console.log(`   ✅ User B successfully acquired seat hold: status=${userBHold.seats[0].status}`);

  // Clean up
  await seatHoldService.releaseSeats(show.id, [seat.id], userB);

  console.log('\n🎉 PASS: Seat Hold TTL and background auto-release verified successfully!\n');
}

runHoldTtlTest()
  .catch((err) => {
    console.error('Fatal error in TTL test:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
