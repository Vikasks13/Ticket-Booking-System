import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { ShowSeat, Booking } from '../types';
import { TicketModal } from '../components/TicketModal';
import confetti from 'canvas-confetti';
import {
  CreditCard,
  ShieldCheck,
  Clock,
  ArrowLeft,
  CheckCircle2,
  Ticket,
  AlertCircle,
  Lock,
} from 'lucide-react';

export const CheckoutPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const state = location.state as {
    showId: string;
    seatIds: string[];
    heldSeats: ShowSeat[];
    expiresAt: string;
    offerToken?: string;
  } | null;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'UPI' | 'APPLE'>('CARD');

  // Form states
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('888');

  useEffect(() => {
    if (!state || !state.seatIds || state.seatIds.length === 0) {
      navigate('/');
    }
  }, [state, navigate]);

  if (!state) return null;

  const totalAmount = state.heldSeats.reduce((sum, s) => sum + s.price, 0);

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await api.post('/bookings/confirm', {
        seatIds: state.seatIds,
        offerToken: state.offerToken,
      });

      if (res.data.success) {
        // Fire celebration confetti!
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
        });

        // Load complete booking with QR code
        const bookingId = res.data.data.bookingId;
        const fullBookingRes = await api.get(`/bookings/${bookingId}`);
        setConfirmedBooking(fullBookingRes.data.data);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Payment confirmation failed or hold expired'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-20">
      {/* Back link */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Seat Selection</span>
      </button>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left Column: Order Summary */}
        <div className="md:col-span-5 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <Ticket className="w-5 h-5 text-indigo-400" />
              <h2 className="font-heading font-bold text-base text-white">Order Summary</h2>
            </div>

            {/* Held Seats List */}
            <div className="space-y-3">
              {state.heldSeats.map((seat) => (
                <div
                  key={seat.id}
                  className="flex items-center justify-between text-xs p-3 rounded-xl bg-slate-800/60 border border-slate-700/60"
                >
                  <div>
                    <div className="font-bold text-white">Seat {seat.seatCode}</div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">
                      {seat.category} Tier
                    </div>
                  </div>
                  <div className="font-mono font-bold text-indigo-300 text-sm">
                    ${seat.price.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="space-y-2 pt-3 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal ({state.heldSeats.length} seats)</span>
                <span>${totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Booking Fee / Taxes</span>
                <span className="text-emerald-400">$0.00 (Waived)</span>
              </div>
              <div className="flex justify-between text-sm font-heading font-bold text-white pt-2 border-t border-slate-800">
                <span>Total Amount</span>
                <span className="text-emerald-400 text-base font-mono">
                  ${totalAmount.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Security Guarantee */}
            <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-800/40 flex items-start gap-2.5 text-[11px] text-indigo-200">
              <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                Seats are locked exclusively for you. Concurrency locks prevent duplicate sales.
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Mock Payment Form */}
        <div className="md:col-span-7">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div>
              <h2 className="font-heading font-bold text-xl text-white">
                Payment & Confirmation
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Mock payment gateway — instant simulated processing
              </p>
            </div>

            {error && (
              <div className="p-4 rounded-xl bg-rose-950/80 border border-rose-700 text-rose-200 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Payment Method Selector */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'CARD', label: 'Credit Card', icon: CreditCard },
                { id: 'UPI', label: 'Instant UPI', icon: Lock },
                { id: 'APPLE', label: 'Apple Pay', icon: ShieldCheck },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id as any)}
                    className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1.5 transition-all ${
                      paymentMethod === m.id
                        ? 'bg-indigo-600/30 border-indigo-500 text-white'
                        : 'bg-slate-800/40 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-indigo-400" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mock Card Form */}
            <form onSubmit={handleConfirmPayment} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Card Number
                </label>
                <div className="relative">
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    required
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-indigo-500 text-center"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    CVC / CVV
                  </label>
                  <input
                    type="text"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    required
                    className="w-full px-4 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs sm:text-sm text-white font-mono focus:outline-none focus:border-indigo-500 text-center"
                  />
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  {loading ? (
                    'Securing Booking & Generating QR...'
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Pay & Confirm ${totalAmount.toFixed(2)}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Ticket Modal on Booking Success */}
      {confirmedBooking && (
        <TicketModal
          booking={confirmedBooking}
          onClose={() => navigate('/my-bookings')}
        />
      )}
    </div>
  );
};
