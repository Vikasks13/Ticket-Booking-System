import { prisma } from '../src/utils/prisma.js';
import { seatHoldService } from '../src/services/seat-hold.service.js';

async function runConcurrencyStressTest() {
  console.log('\n=============================================================');
  console.log('⚡ RUNNING CONCURRENCY STRESS TEST: 20 Simultaneous Seat Holds');
  console.log('=============================================================\n');

  // Find a show and available seat
  const show = await prisma.show.findFirst({
    where: { status: 'PUBLISHED' },
    include: { showSeats: { where: { status: 'AVAILABLE' }, take: 1 } },
  });

  if (!show || show.showSeats.length === 0) {
    console.error('❌ No available seats found for testing. Please run seed script first.');
    process.exit(1);
  }

  const targetSeat = show.showSeats[0];
  console.log(`🎯 Target Show: "${show.title}" (ID: ${show.id})`);
  console.log(`🎯 Target Seat: "${targetSeat.seatCode}" (ID: ${targetSeat.id}, Category: ${targetSeat.category})`);

  // Ensure seat is available before starting
  await prisma.showSeat.update({
    where: { id: targetSeat.id },
    data: { status: 'AVAILABLE', heldByUserId: null, holdExpiresAt: null },
  });

  // Pre-create 20 valid test customer records in database
  const NUM_REQUESTS = 20;
  const testUsers: string[] = [];

  for (let i = 1; i <= NUM_REQUESTS; i++) {
    const email = `stress-test-user-${i}@example.com`;
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name: `Stress User ${i}`,
        passwordHash: 'dummy-hash',
        role: 'CUSTOMER' as any,
      },
    });
    testUsers.push(user.id);
  }

  console.log(`👥 Prepared ${NUM_REQUESTS} simulated customer accounts`);
  console.log(`🚀 Dispatching ${NUM_REQUESTS} parallel hold requests at the exact same millisecond...`);

  const startTime = Date.now();

  const results = await Promise.allSettled(
    testUsers.map((userId) =>
      seatHoldService.holdSeats(show.id, [targetSeat.id], userId, 5)
    )
  );

  const duration = Date.now() - startTime;

  let successCount = 0;
  let conflictCount = 0;
  let errorDetails: any[] = [];
  let successfulUser: string | null = null;

  results.forEach((res, index) => {
    const userId = testUsers[index];
    if (res.status === 'fulfilled') {
      successCount++;
      successfulUser = userId;
      console.log(`  ✅ [Request #${index + 1}] (${userId}) SUCCESS -> Acquired Hold`);
    } else {
      conflictCount++;
      const reason = res.reason;
      errorDetails.push({ userId, reason: reason?.message || reason });
      console.log(`  🛑 [Request #${index + 1}] (${userId}) REJECTED (${reason?.statusCode || 409}) -> ${reason?.message}`);
    }
  });

  console.log('\n----------------- TEST RESULTS SUMMARY -----------------');
  console.log(`Total Parallel Requests: ${NUM_REQUESTS}`);
  console.log(`Successful Holds:       ${successCount} (Expected: 1)`);
  console.log(`Rejected Conflicts:     ${conflictCount} (Expected: ${NUM_REQUESTS - 1})`);
  console.log(`Execution Duration:     ${duration} ms`);

  // Verify database record
  const finalSeatRecord = await prisma.showSeat.findUnique({
    where: { id: targetSeat.id },
  });

  console.log(`\n🔍 Verifying Database Record:`);
  console.log(`Seat Code:     ${finalSeatRecord?.seatCode}`);
  console.log(`Status:        ${finalSeatRecord?.status}`);
  console.log(`Held By User:  ${finalSeatRecord?.heldByUserId}`);
  console.log(`Expires At:    ${finalSeatRecord?.holdExpiresAt?.toISOString()}`);

  // Clean up held seat
  if (successfulUser) {
    await seatHoldService.releaseSeats(show.id, [targetSeat.id], successfulUser);
  }

  if (successCount === 1 && conflictCount === NUM_REQUESTS - 1 && finalSeatRecord?.status === 'HELD') {
    console.log('\n🎉 PASS: Strict concurrency safety verified! Exactly 1 hold granted, 19 conflicts rejected.\n');
  } else {
    console.error('\n❌ FAIL: Concurrency violation detected!');
    process.exit(1);
  }
}

runConcurrencyStressTest()
  .catch((err) => {
    console.error('Fatal error during concurrency test:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
