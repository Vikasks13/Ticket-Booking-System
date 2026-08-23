export type Role = 'CUSTOMER' | 'ORGANISER' | 'ADMIN';
export type ShowType = 'MOVIE' | 'CONCERT';
export type SeatCategory = 'STANDARD' | 'PREMIUM' | 'VIP';
export type SeatStatus = 'AVAILABLE' | 'HELD' | 'OFFERED' | 'BOOKED';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface Venue {
  id: string;
  name: string;
  address: string;
  city: string;
  totalRows: number;
  totalColumns: number;
  _count?: {
    seats: number;
    shows: number;
  };
}

export interface ShowSeat {
  id: string;
  seatId: string;
  seatCode: string;
  rowLabel: string;
  seatNumber: number;
  category: SeatCategory;
  price: number;
  status: SeatStatus;
  isHeldByMe?: boolean;
  holdExpiresAt?: string | null;
}

export interface Show {
  id: string;
  title: string;
  description?: string;
  type: ShowType;
  posterUrl?: string;
  venueId: string;
  organiserId: string;
  startTime: string;
  endTime: string;
  categoryPricing: Record<SeatCategory, number>;
  status: string;
  venue: Venue;
  organiser?: {
    id: string;
    name: string;
    email: string;
  };
  totalSeats?: number;
  availableSeats?: number;
  bookedSeats?: number;
  heldSeats?: number;
  isSoldOut?: boolean;
  categoryStats?: Record<string, { total: number; available: number; price: number }>;
  seats?: ShowSeat[];
  categoryStatus?: Record<string, { total: number; available: number; isSoldOut: boolean; price: number }>;
}

export interface BookingSeat {
  id: string;
  showSeatId: string;
  seatCode: string;
  category: SeatCategory;
  priceAtBooking: number;
}

export interface Booking {
  id: string;
  bookingReference: string;
  userId: string;
  showId: string;
  status: 'CONFIRMED' | 'CANCELLED';
  totalAmount: number;
  qrCodeDataUrl?: string;
  paymentStatus: 'PENDING' | 'COMPLETED' | 'REFUNDED';
  createdAt: string;
  show: Show;
  bookingSeats: BookingSeat[];
  user?: {
    id: string;
    name: string;
    email: string;
  };
}

export interface WaitlistEntry {
  id: string;
  showId: string;
  category: SeatCategory;
  userId: string;
  status: 'WAITING' | 'OFFERED' | 'ACCEPTED' | 'EXPIRED' | 'CANCELLED';
  offeredShowSeatId?: string | null;
  offerExpiresAt?: string | null;
  offerToken?: string | null;
  priority: number;
  createdAt: string;
  show: Show;
  offeredShowSeat?: ShowSeat | null;
}

export interface WaitlistOfferDetails {
  waitlistEntryId: string;
  showId: string;
  showTitle: string;
  showTime: string;
  venueName: string;
  category: SeatCategory;
  seat: ShowSeat;
  offerExpiresAt: string;
  customer: {
    id: string;
    name: string;
    email: string;
  };
  secondsRemaining: number;
}
