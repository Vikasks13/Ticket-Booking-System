import React from 'react';
import { Booking } from '../types';
import { X, Download, Printer, CheckCircle2, Calendar, MapPin, Ticket as TicketIcon } from 'lucide-react';

interface TicketModalProps {
  booking: Booking | null;
  onClose: () => void;
}

export const TicketModal: React.FC<TicketModalProps> = ({ booking, onClose }) => {
  if (!booking) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQR = () => {
    if (!booking.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = booking.qrCodeDataUrl;
    link.download = `Ticket-QR-${booking.bookingReference}.png`;
    link.click();
  };

  const seatsList = booking.bookingSeats.map((s) => s.seatCode).join(', ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl text-slate-100 relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 p-5 text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-black/30 hover:bg-black/50 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="inline-flex p-2 bg-white/20 rounded-full mb-2">
            <CheckCircle2 className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-heading font-bold text-white">E-Ticket & QR Pass</h2>
          <p className="text-xs text-indigo-100 font-mono mt-0.5 tracking-wider">
            REF: {booking.bookingReference}
          </p>
        </div>

        {/* Ticket Body */}
        <div className="p-6 space-y-5">
          {/* QR Code */}
          <div className="flex flex-col items-center justify-center p-4 bg-white rounded-xl shadow-inner border border-slate-300">
            {booking.qrCodeDataUrl ? (
              <img
                src={booking.qrCodeDataUrl}
                alt="Ticket QR Code"
                className="w-48 h-48 object-contain"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-slate-500 text-xs">
                Generating QR Code...
              </div>
            )}
            <span className="text-[11px] font-mono text-slate-600 mt-2 font-medium">
              Scan for entry at venue gate
            </span>
          </div>

          {/* Event Details */}
          <div className="space-y-2.5 text-xs bg-slate-800/60 p-4 rounded-xl border border-slate-700/60">
            <div className="font-heading font-bold text-sm text-white">
              {booking.show.title}
            </div>

            <div className="flex items-center gap-2 text-slate-300">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>{new Date(booking.show.startTime).toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-2 text-slate-300">
              <MapPin className="w-3.5 h-3.5 text-indigo-400" />
              <span>
                {booking.show.venue?.name}, {booking.show.venue?.city}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-700">
              <div className="flex items-center gap-1.5">
                <TicketIcon className="w-3.5 h-3.5 text-purple-400" />
                <span className="font-medium text-slate-200">Seats:</span>
                <span className="font-bold text-indigo-300">{seatsList}</span>
              </div>
              <div>
                <span className="text-slate-400 mr-1.5">Paid:</span>
                <strong className="text-emerald-400 text-sm">
                  ${booking.totalAmount.toFixed(2)}
                </strong>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={handleDownloadQR}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              Download QR
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-md shadow-indigo-900/40"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Pass
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
