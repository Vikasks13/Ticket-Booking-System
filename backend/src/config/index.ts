import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/ticket_booking?schema=public',
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'ticket_booking_super_secret_access_key_2026',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'ticket_booking_super_secret_refresh_key_2026',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '1h',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '7d',
  },
  seatHold: {
    ttlMinutes: parseInt(process.env.SEAT_HOLD_TTL_MINUTES || '10', 10),
    waitlistOfferTtlMinutes: parseInt(process.env.WAITLIST_OFFER_TTL_MINUTES || '15', 10),
    sweeperIntervalSeconds: parseInt(process.env.SWEEPER_INTERVAL_SECONDS || '5', 10),
  },
  email: {
    useMock: process.env.USE_MOCK_EMAIL !== 'false',
    smtpHost: process.env.SMTP_HOST || 'smtp.mailtrap.io',
    smtpPort: parseInt(process.env.SMTP_PORT || '2525', 10),
    smtpUser: process.env.SMTP_USER || '',
    smtpPass: process.env.SMTP_PASS || '',
    fromEmail: process.env.FROM_EMAIL || 'tickets@ticketmasterpiece.io',
  },
};
