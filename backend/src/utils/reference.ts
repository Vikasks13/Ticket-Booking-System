import crypto from 'crypto';

export function generateBookingReference(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // exclude ambiguous characters like I, O, 0, 1
  let code = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return `BKG-${code}`;
}

export function generateOfferToken(): string {
  return crypto.randomBytes(24).toString('hex');
}
