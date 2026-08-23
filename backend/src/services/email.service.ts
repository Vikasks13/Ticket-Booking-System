import nodemailer from 'nodemailer';
import { config } from '../config/index.js';

export interface TicketEmailData {
  toEmail: string;
  customerName: string;
  bookingReference: string;
  showTitle: string;
  showTime: string;
  venueName: string;
  venueAddress: string;
  seats: string[];
  totalAmount: number;
  qrCodeDataUrl: string;
}

export interface WaitlistOfferEmailData {
  toEmail: string;
  customerName: string;
  showTitle: string;
  showTime: string;
  venueName: string;
  category: string;
  seatCode: string;
  price: number;
  offerExpiresAt: Date;
  offerToken: string;
  claimUrl: string;
}

// In-memory email store for testing/development inspection
export const sentEmailsLog: Array<{
  id: string;
  type: 'TICKET_CONFIRMATION' | 'WAITLIST_OFFER' | 'BOOKING_CANCELLED';
  to: string;
  subject: string;
  sentAt: Date;
  payload: any;
}> = [];

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    if (!config.email.useMock && config.email.smtpUser) {
      this.transporter = nodemailer.createTransporter({
        host: config.email.smtpHost,
        port: config.email.smtpPort,
        auth: {
          user: config.email.smtpUser,
          pass: config.email.smtpPass,
        },
      });
    }
  }

  async sendTicketConfirmation(data: TicketEmailData): Promise<boolean> {
    const subject = `🎟️ Booking Confirmed: ${data.showTitle} [${data.bookingReference}]`;
    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: #ffffff; padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 24px;">Booking Confirmed!</h1>
          <p style="margin: 6px 0 0 0; opacity: 0.9;">Ref: <strong>${data.bookingReference}</strong></p>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <p>Hi <strong>${data.customerName}</strong>,</p>
          <p>Your seats are secured for <strong>${data.showTitle}</strong>. Here are your booking details:</p>
          
          <div style="background: #f8fafc; border-left: 4px solid #6366f1; padding: 16px; margin: 18px 0; border-radius: 4px;">
            <p style="margin: 4px 0;"><strong>Event:</strong> ${data.showTitle}</p>
            <p style="margin: 4px 0;"><strong>Date & Time:</strong> ${data.showTime}</p>
            <p style="margin: 4px 0;"><strong>Venue:</strong> ${data.venueName} (${data.venueAddress})</p>
            <p style="margin: 4px 0;"><strong>Seats:</strong> <span style="background: #e0e7ff; color: #3730a3; padding: 2px 8px; border-radius: 4px; font-weight: bold;">${data.seats.join(', ')}</span></p>
            <p style="margin: 4px 0;"><strong>Total Paid:</strong> $${data.totalAmount.toFixed(2)}</p>
          </div>

          <div style="text-align: center; margin: 28px 0;">
            <p style="margin-bottom: 12px; font-weight: 600; color: #475569;">Show this QR Code at the venue entrance:</p>
            <img src="${data.qrCodeDataUrl}" alt="Ticket QR Code" style="width: 200px; height: 200px; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #fff;" />
          </div>

          <p style="color: #64748b; font-size: 13px; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 16px;">
            Need to manage or cancel your ticket? Visit your profile dashboard on the portal.
          </p>
        </div>
      </div>
    `;

    sentEmailsLog.unshift({
      id: Math.random().toString(36).substring(2, 9),
      type: 'TICKET_CONFIRMATION',
      to: data.toEmail,
      subject,
      sentAt: new Date(),
      payload: data,
    });

    console.log(`\n================== [EMAIL SENT] ==================`);
    console.log(`To: ${data.toEmail}`);
    console.log(`Subject: ${subject}`);
    console.log(`Booking Ref: ${data.bookingReference}`);
    console.log(`Seats: ${data.seats.join(', ')}`);
    console.log(`==================================================\n`);

    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: config.email.fromEmail,
          to: data.toEmail,
          subject,
          html,
        });
      } catch (err) {
        console.error('Failed to send live email via SMTP:', err);
      }
    }

    return true;
  }

  async sendWaitlistOffer(data: WaitlistOfferEmailData): Promise<boolean> {
    const subject = `🎉 Seat Available: Claim your ticket for ${data.showTitle}! (15 Min Window)`;
    const expiresFormatted = data.offerExpiresAt.toLocaleTimeString();

    const html = `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
        <div style="background: linear-gradient(135deg, #059669 0%, #10b981 100%); color: #ffffff; padding: 24px; text-align: center;">
          <h1 style="margin: 0; font-size: 22px;">A Seat Just Opened Up!</h1>
          <p style="margin: 6px 0 0 0; font-size: 14px;">Waitlist Notification for <strong>${data.showTitle}</strong></p>
        </div>
        <div style="padding: 24px; color: #1e293b;">
          <p>Hi <strong>${data.customerName}</strong>,</p>
          <p>Great news! A seat in your requested category <strong>(${data.category})</strong> has opened up due to a cancellation:</p>
          
          <div style="background: #ecfdf5; border-left: 4px solid #10b981; padding: 16px; margin: 18px 0; border-radius: 4px;">
            <p style="margin: 4px 0;"><strong>Event:</strong> ${data.showTitle}</p>
            <p style="margin: 4px 0;"><strong>Seat Code:</strong> ${data.seatCode} (${data.category})</p>
            <p style="margin: 4px 0;"><strong>Price:</strong> $${data.price.toFixed(2)}</p>
            <p style="margin: 4px 0; color: #dc2626;"><strong>Offer Expires At:</strong> ${expiresFormatted} (Strict 15-minute window)</p>
          </div>

          <p>This seat is held exclusively for you. If you do not complete your checkout before <strong>${expiresFormatted}</strong>, it will automatically be released to the next person in line.</p>

          <div style="text-align: center; margin: 28px 0;">
            <a href="${data.claimUrl}" style="background: #059669; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; font-size: 16px; display: inline-block;">
              Claim & Book Seat Now →
            </a>
          </div>

          <p style="color: #64748b; font-size: 13px; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 16px;">
            Direct link: <a href="${data.claimUrl}">${data.claimUrl}</a>
          </p>
        </div>
      </div>
    `;

    sentEmailsLog.unshift({
      id: Math.random().toString(36).substring(2, 9),
      type: 'WAITLIST_OFFER',
      to: data.toEmail,
      subject,
      sentAt: new Date(),
      payload: data,
    });

    console.log(`\n============== [WAITLIST OFFER EMAIL] ==============`);
    console.log(`To: ${data.toEmail}`);
    console.log(`Subject: ${subject}`);
    console.log(`Claim URL: ${data.claimUrl}`);
    console.log(`Expires At: ${data.offerExpiresAt.toISOString()}`);
    console.log(`====================================================\n`);

    if (this.transporter) {
      try {
        await this.transporter.sendMail({
          from: config.email.fromEmail,
          to: data.toEmail,
          subject,
          html,
        });
      } catch (err) {
        console.error('Failed to send live email via SMTP:', err);
      }
    }

    return true;
  }
}

export const emailService = new EmailService();
