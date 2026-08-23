import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Booking, WaitlistEntry } from '../types';
import { TicketModal } from '../components/TicketModal';
import {
  Ticket,
  Calendar,
  MapPin,
  QrCode,
  XCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  Users,
  ExternalLink,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const CustomerBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [waitlists, setWaitlists] = useState<WaitlistEntry[]>([]);
  const [activeTab, setActiveTab] = useState<'BOOKINGS' | 'WAITLIST'>('BOOKINGS');
  const [loading, setLoading] = useState(true);
  const [selectedBookingForQR, setSelectedBookingForQR] = useState<Booking | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [bookingsRes, waitlistRes] = await Promise.all([
        api.get('/bookings/my'),
        api.get('/waitlist/my'),
      ]);

      if (bookingsRes.data.success) {
        setBookings(bookingsRes.data.data);
      }
      if (waitlistRes.data.success) {
        setWaitlists(waitlistRes.data.data);
      }
    } catch (err) {
      console.error('Failed to load user bookings/waitlists', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCancelBooking = async (bookingId: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking? Your seats will be immediately offered to the next waitlisted customer.')) {
      return;
    }

    setCancellingId(bookingId);
    try {
      const res = await api.post(`/bookings/${bookingId}/cancel`);
      if (res.data.success) {
        setActionMessage('Booking cancelled and refund issued. Freed seats were offered to the waitlist queue.');
        await fetchData();
      }
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
            My Bookings & Waitlist
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Access your QR codes, active passes, and waitlist offer statuses
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center bg-slate-900 border border-slate-800 rounded-xl p-1">
          <button
            onClick={() => setActiveTab('BOOKINGS')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'BOOKINGS'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Ticket className="w-3.5 h-3.5" />
            <span>Bookings ({bookings.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('WAITLIST')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-colors flex items-center gap-1.5 ${
              activeTab === 'WAITLIST'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Waitlists ({waitlists.length})</span>
          </button>
        </div>
      </div>

      {/* Action Banner */}
      {actionMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/80 border border-emerald-700 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Loading your passes...</p>
        </div>
      ) : activeTab === 'BOOKINGS' ? (
        bookings.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800">
            <Ticket className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-white">No active bookings yet</h3>
            <p className="text-xs text-slate-400 mt-1">Browse shows and book your favorite seats!</p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-md transition-colors"
            >
              Browse Events
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bookings.map((b) => {
              const isCancelled = b.status === 'CANCELLED';
              const seatsList = b.bookingSeats?.map((s) => s.seatCode).join(', ');

              return (
                <div
                  key={b.id}
                  className={`rounded-2xl bg-slate-900 border ${
                    isCancelled ? 'border-slate-800 opacity-60' : 'border-slate-800 hover:border-indigo-500/50'
                  } p-5 space-y-4 shadow-xl flex flex-col justify-between transition-all`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-xs text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-md border border-indigo-800/60">
                        {b.bookingReference}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                          isCancelled
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>

                    <h3 className="font-heading font-bold text-lg text-white">
                      {b.show?.title}
                    </h3>

                    <div className="space-y-1.5 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{new Date(b.show?.startTime).toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-purple-400" />
                        <span>{b.show?.venue?.name}, {b.show?.venue?.city}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Ticket className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Seats: <strong className="text-white">{seatsList}</strong></span>
                      </div>
                    </div>
                  </div>

                  {/* Actions & Price */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400">Total Paid</div>
                      <div className="font-heading font-bold text-base text-emerald-400">
                        ${b.totalAmount.toFixed(2)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!isCancelled && (
                        <>
                          <button
                            onClick={() => handleCancelBooking(b.id)}
                            disabled={cancellingId === b.id}
                            className="px-3 py-2 bg-slate-800 hover:bg-rose-900/40 text-slate-400 hover:text-rose-300 text-xs font-semibold rounded-xl border border-slate-700 hover:border-rose-700/60 transition-colors"
                          >
                            {cancellingId === b.id ? 'Cancelling...' : 'Cancel'}
                          </button>

                          <button
                            onClick={() => setSelectedBookingForQR(b)}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors shadow-md shadow-indigo-900/40"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>View QR Pass</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : waitlists.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800">
          <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No active waitlist entries</h3>
          <p className="text-xs text-slate-400 mt-1">
            When an event category sells out, you can join the queue to be offered seats upon cancellations.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {waitlists.map((w) => {
            const isOffered = w.status === 'OFFERED';
            const isExpired = w.status === 'EXPIRED';

            return (
              <div
                key={w.id}
                className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4 shadow-xl"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded text-[10px] font-bold uppercase tracking-wider bg-purple-950 text-purple-300 border border-purple-800">
                    {w.category} Category
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      isOffered
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-700 animate-pulse'
                        : isExpired
                        ? 'bg-slate-800 text-slate-500'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {w.status}
                  </span>
                </div>

                <div>
                  <h3 className="font-heading font-bold text-lg text-white">
                    {w.show?.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Joined Queue on: {new Date(w.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {isOffered && w.offerToken ? (
                  <div className="p-3 bg-emerald-950/60 rounded-xl border border-emerald-700/60 space-y-2">
                    <div className="font-bold text-xs text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Seat Available! 15-Minute Offer Active</span>
                    </div>
                    <Link
                      to={`/waitlist-offer/${w.offerToken}`}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 shadow-md"
                    >
                      <span>Claim & Book Offered Seat →</span>
                    </Link>
                  </div>
                ) : (
                  <div className="text-xs text-slate-400 bg-slate-800/40 p-3 rounded-xl border border-slate-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-400" />
                    <span>Queue Priority: #{w.priority || 1}. You will receive an email offer on next cancellation.</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* QR Ticket Modal */}
      {selectedBookingForQR && (
        <TicketModal
          booking={selectedBookingForQR}
          onClose={() => setSelectedBookingForQR(null)}
        />
      )}
    </div>
  );
};
