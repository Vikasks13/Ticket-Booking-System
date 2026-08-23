export const SEAT_CATEGORIES = {
  STANDARD: 'STANDARD',
  PREMIUM: 'PREMIUM',
  VIP: 'VIP',
} as const;

export const SEAT_STATUS = {
  AVAILABLE: 'AVAILABLE',
  HELD: 'HELD',
  OFFERED: 'OFFERED',
  BOOKED: 'BOOKED',
} as const;

export const BOOKING_STATUS = {
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
} as const;

export const WAITLIST_STATUS = {
  WAITING: 'WAITING',
  OFFERED: 'OFFERED',
  ACCEPTED: 'ACCEPTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
} as const;

export const ROLES = {
  ADMIN: 'ADMIN',
  ORGANISER: 'ORGANISER',
  CUSTOMER: 'CUSTOMER',
} as const;

export const SOCKET_EVENTS = {
  JOIN_SHOW: 'join:show',
  LEAVE_SHOW: 'leave:show',
  SEATS_UPDATED: 'seats:updated',
  SHOW_SOLDOUT: 'show:soldout',
  HOLD_EXPIRED: 'hold:expired',
  WAITLIST_OFFER_READY: 'waitlist:offer_ready',
} as const;
