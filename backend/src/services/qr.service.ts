import QRCode from 'qrcode';

export interface QRCodePayload {
  bookingReference: string;
  showId: string;
  showTitle: string;
  seats: string[];
  customerName: string;
  timestamp: string;
}

export async function generateTicketQRCode(payload: QRCodePayload): Promise<string> {
  const dataString = JSON.stringify(payload);
  return QRCode.toDataURL(dataString, {
    errorCorrectionLevel: 'H',
    margin: 2,
    scale: 8,
    color: {
      dark: '#0f172a', // Slate 900
      light: '#ffffff',
    },
  });
}

export async function generateTicketQRCodeBuffer(payload: QRCodePayload): Promise<Buffer> {
  const dataString = JSON.stringify(payload);
  return QRCode.toBuffer(dataString, {
    errorCorrectionLevel: 'H',
    margin: 2,
    scale: 8,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}
