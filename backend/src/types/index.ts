import { Request } from 'express';
import { Role } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface AuthRequest extends Request {
  user?: AuthenticatedUser;
}

export interface SeatHoldPayload {
  seatIds: string[];
}

export interface ConfirmBookingPayload {
  seatIds: string[];
  paymentToken?: string;
  offerToken?: string;
}

export interface JoinWaitlistPayload {
  category: 'STANDARD' | 'PREMIUM' | 'VIP';
}

export interface CreateShowPayload {
  title: string;
  description?: string;
  type: 'MOVIE' | 'CONCERT';
  posterUrl?: string;
  venueId: string;
  startTime: string;
  endTime: string;
  categoryPricing: Record<string, number>;
}

export interface CreateVenuePayload {
  name: string;
  address: string;
  city: string;
  totalRows: number;
  totalColumns: number;
  seatLayoutConfig?: any;
}
