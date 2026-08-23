import { prisma } from '../src/utils/prisma.js';
import { seatHoldService } from '../src/services/seat-hold.service.js';
import { bookingService } from '../src/services/booking.service.js';
import { waitlistService } from '../src/services/waitlist.service.js';
import { sentEmailsLog } from '../src/services/email.service.js';

async function runWaitlistFlowTest() {
  console.log('\n=============================================================');
  console.log('📋 RUNNING WAITLIST AUTO-ASSIGNMENT & OFFER TEST');
  console.log('=============================================================\n');

  // Find customers
  const customers = await prisma.user.findMany({
    where: { role: 'CUSTOMER' },
    take: 2,
  });

  if (customers.length < 2) {
    console.error('❌ Need at least 2 demo customers. Run seed first.');
    process.exit(1);
  }

  const customerA = customers[0];
  const customerB = customers[1];

  const show = await prisma.show.findFirst({
    where: { status: 'PUBLISHED' },
    include: {
      showSeats: { where: { status: 'AVAILABLE', category: 'VIP' }, take: 1 },
    },
  });

  if (!show || show.showSeats.length === 0) {
    console.error('❌ No available VIP seats found.');
    process.exit(1);
  }

  const vipSeat = show.showSeats[0];
  console.log(`🎯 Show: "${show.title}", Target VIP Seat: ${vipSeat.seatCode}`);

  // Step 1: Customer A holds and confirms booking
  console.log(`1️⃣ Customer A (${customerA.name}) books seat ${vipSeat.seatCode}...`);
  await seatHoldService.holdSeats(show.id, [vipSeat.id], customerA.id, 5);
  const bookingA = await bookingService.confirmBooking(customerA.id, [vipSeat.id]);
  console.log(`   ✅ Customer A Booking Confirmed: Ref=${bookingA.bookingReference}, Status=${bookingA.status}`);

  // Step 2: Customer B joins waitlist for VIP category
  console.log(`2️⃣ Customer B (${customerB.name}) joins VIP waitlist for this show...`);
  const waitlistEntry = await waitlistService.joinWaitlist(show.id, 'VIP' as any, customerB.id);
  console.log(`   ✅ Customer B joined waitlist at position: ${waitlistEntry.position}`);

  // Step 3: Customer A cancels their booking
  console.log(`3️⃣ Customer A cancels their booking...`);
  const initialEmailCount = sentEmailsLog.length;
  const cancelResult = await bookingService.cancelBooking(bookingA.bookingId, customerA.id, customerA.role);
  console.log(`   ✅ Booking cancelled. Triggered waitlist auto-offer!`);

  // Step 4: Verify seat is now in OFFERED status for Customer B
  const seatAfterCancel = await prisma.showSeat.findUnique({ where: { id: vipSeat.id } });
  const waitlistAfterCancel = await prisma.waitlistEntry.findUnique({ where: { id: waitlistEntry.id } });

  console.log(`4️⃣ Verifying seat and waitlist states:`);
  console.log(`   Seat Status:           ${seatAfterCancel?.status} (Expected: OFFERED)`);
  console.log(`   Seat Held By:          ${seatAfterCancel?.heldByUserId} (Expected: ${customerB.id})`);
  console.log(`   Waitlist Entry Status: ${waitlistAfterCancel?.status} (Expected: OFFERED)`);
  console.log(`   Offer Token Generated: ${waitlistAfterCancel?.offerToken ? 'YES' : 'NO'}`);
  console.log(`   Offer Expires At:      ${waitlistAfterCancel?.offerExpiresAt?.toISOString()}`);

  if (seatAfterCancel?.status !== 'OFFERED' || waitlistAfterCancel?.status !== 'OFFERED' || !waitlistAfterCancel.offerToken) {
    console.error('❌ Waitlist auto-offer failed to transition properly');
    process.exit(1);
  }

  // Step 5: Verify email was logged
  const offerEmail = sentEmailsLog.find((e) => e.type === 'WAITLIST_OFFER' && e.to === customerB.email);
  if (offerEmail) {
    console.log(`   ✅ Waitlist notification email successfully dispatched to ${customerB.email}`);
  }

  // Step 6: Customer B claims offer via token and confirms booking
  console.log(`5️⃣ Customer B verifies offer token and confirms checkout...`);
  const verifiedOffer = await waitlistService.getOfferByToken(waitlistAfterCancel.offerToken);
  console.log(`   Verified offer for seat ${verifiedOffer.seat?.seatCode}, time remaining: ${verifiedOffer.secondsRemaining}s`);

  const bookingB = await bookingService.confirmBooking(
    customerB.id,
    [vipSeat.id],
    waitlistAfterCancel.offerToken
  );
  console.log(`   ✅ Customer B Booking Confirmed via Waitlist Offer: Ref=${bookingB.bookingReference}`);

  // Step 7: Verify final database status
  const finalWaitlist = await prisma.waitlistEntry.findUnique({ where: { id: waitlistEntry.id } });
  const finalSeat = await prisma.showSeat.findUnique({ where: { id: vipSeat.id } });

  console.log(`   Final Waitlist Entry Status: ${finalWaitlist?.status} (Expected: ACCEPTED)`);
  console.log(`   Final Seat Status:           ${finalSeat?.status} (Expected: BOOKED)`);

  if (finalWaitlist?.status === 'ACCEPTED' && finalSeat?.status === 'BOOKED') {
    console.log('\n🎉 PASS: Waitlist auto-assignment, time-limited offer, and booking handover verified end-to-end!\n');
  } else {
    console.error('❌ Waitlist acceptance verification failed');
    process.exit(1);
  }
}

runWaitlistFlowTest()
  .catch((err) => {
    console.error('Fatal error in waitlist test:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
