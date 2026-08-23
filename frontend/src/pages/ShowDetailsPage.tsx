import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { Show, ShowSeat, SeatCategory } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { SeatGrid } from '../components/SeatGrid';
import { SeatLegend } from '../components/SeatLegend';
import { HoldTimer } from '../components/HoldTimer';
import { WaitlistModal } from '../components/WaitlistModal';
import {
  Calendar,
  MapPin,
  Ticket,
  Users,
  Film,
  Music,
  ArrowLeft,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

export const ShowDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { socket, joinShow, leaveShow } = useSocket();

  const [show, setShow] = useState<Show | null>(null);
  const [seats, setSeats] = useState<ShowSeat[]>([]);
  const [selectedSeatIds, setSelectedSeatIds] = useState<string[]>([]);
  const [holdExpiresAt, setHoldExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [waitlistModalOpen, setWaitlistModalOpen] = useState(false);
  const [waitlistCategory, setWaitlistCategory] = useState<SeatCategory>('PREMIUM');

  // 1. Fetch Show & Seats
  const fetchShowDetails = async () => {
    try {
      const res = await api.get(`/shows/${id}`);
      if (res.data.success) {
        setShow(res.data.data);
        const fetchedSeats: ShowSeat[] = res.data.data.seats || [];
        setSeats(fetchedSeats);

        // Check if any seat is already held by this user
        const myHeldSeats = fetchedSeats.filter((s) => s.isHeldByMe);
        if (myHeldSeats.length > 0) {
          setSelectedSeatIds(myHeldSeats.map((s) => s.id));
          if (myHeldSeats[0].holdExpiresAt) {
            setHoldExpiresAt(myHeldSeats[0].holdExpiresAt);
          }
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load show details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchShowDetails();
      joinShow(id);

      return () => {
        leaveShow(id);
      };
    }
  }, [id, user?.id]);

  // 2. Real-time Socket.IO updates
  useEffect(() => {
    if (!socket || !id) return;

    const handleSeatsUpdated = (data: { showId: string; seats: any[] }) => {
      if (data.showId === id) {
        setSeats((prevSeats) => {
          const updateMap = new Map(data.seats.map((s) => [s.id, s]));
          return prevSeats.map((current) => {
            if (updateMap.has(current.id)) {
              const updated = updateMap.get(current.id)!;
              const isHeldByMe =
                (updated.status === 'HELD' || updated.status === 'OFFERED') &&
                updated.heldByUserId === user?.id;

              return {
                ...current,
                status: updated.status,
                heldByUserId: updated.heldByUserId,
                holdExpiresAt: updated.holdExpiresAt,
                isHeldByMe,
              };
            }
            return current;
          });
        });
      }
    };

    const handleHoldExpired = (data: { showId: string; seatIds: string[]; userId?: string }) => {
      if (data.showId === id && data.userId === user?.id) {
        setSelectedSeatIds([]);
        setHoldExpiresAt(null);
        setError('Your seat hold has expired due to inactivity.');
      }
    };

    socket.on('seats:updated', handleSeatsUpdated);
    socket.on('hold:expired', handleHoldExpired);

    return () => {
      socket.off('seats:updated', handleSeatsUpdated);
      socket.off('hold:expired', handleHoldExpired);
    };
  }, [socket, id, user?.id]);

  // 3. Handle Seat Click & Hold Toggle
  const handleSeatClick = async (seat: ShowSeat) => {
    if (!user) {
      navigate('/login');
      return;
    }

    setError(null);

    // If seat is currently held by this user, release it
    if (selectedSeatIds.includes(seat.id) || seat.isHeldByMe) {
      try {
        await api.post(`/shows/${id}/release`, { seatIds: [seat.id] });
        setSelectedSeatIds((prev) => prev.filter((sId) => sId !== seat.id));
        if (selectedSeatIds.length <= 1) {
          setHoldExpiresAt(null);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || 'Failed to release seat');
      }
      return;
    }

    // Otherwise, hold the seat
    const newSeatsToHold = [...selectedSeatIds, seat.id];
    try {
      const res = await api.post(`/shows/${id}/hold`, {
        seatIds: newSeatsToHold,
      });

      if (res.data.success) {
        setSelectedSeatIds(newSeatsToHold);
        setHoldExpiresAt(res.data.data.expiresAt);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not hold seat (already selected by someone else)');
    }
  };

  // 4. Release all holds manually
  const handleReleaseAll = async () => {
    if (!id || selectedSeatIds.length === 0) return;
    try {
      await api.post(`/shows/${id}/release`, { seatIds: selectedSeatIds });
      setSelectedSeatIds([]);
      setHoldExpiresAt(null);
    } catch (err) {
      console.error(err);
    }
  };

  // 5. Navigate to Checkout
  const handleProceedToCheckout = () => {
    if (selectedSeatIds.length === 0) return;
    navigate('/checkout', {
      state: {
        showId: show?.id,
        seatIds: selectedSeatIds,
        heldSeats: heldSeatsList,
        expiresAt: holdExpiresAt,
      },
    });
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-400">Loading interactive seat map...</p>
      </div>
    );
  }

  if (!show) {
    return (
      <div className="py-16 text-center text-slate-400">
        <p>Show not found.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-4 py-2 bg-slate-800 text-xs text-white rounded-lg"
        >
          Back to Events
        </button>
      </div>
    );
  }

  const heldSeatsList = seats.filter((s) => selectedSeatIds.includes(s.id));
  const categoryStatus = show.categoryStatus || {};

  return (
    <div className="space-y-8 pb-32">
      {/* Back Button */}
      <button
        onClick={() => navigate('/')}
        className="inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Events</span>
      </button>

      {/* Show Header & Backdrop */}
      <div className="relative rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 p-6 sm:p-8 flex flex-col md:flex-row gap-6 items-start justify-between shadow-2xl">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 flex items-center gap-1">
              {show.type === 'MOVIE' ? <Film className="w-3 h-3" /> : <Music className="w-3 h-3" />}
              {show.type}
            </span>
            <span className="text-xs text-slate-400">Hosted by {show.organiser?.name || 'Apex Entertainment'}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            {show.title}
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {show.description}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 pt-2">
            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>{new Date(show.startTime).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700">
              <MapPin className="w-3.5 h-3.5 text-purple-400" />
              <span>{show.venue?.name}, {show.venue?.city}</span>
            </div>
          </div>
        </div>

        {/* Waitlist Callout if any category is full */}
        <div className="w-full md:w-auto flex flex-col gap-2 shrink-0">
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs space-y-2">
            <div className="font-semibold text-slate-200 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-amber-400" />
              <span>Category Waitlists</span>
            </div>
            <p className="text-[11px] text-slate-400 max-w-xs">
              Get notified immediately via email if a seat opens up due to cancellation.
            </p>
            <button
              onClick={() => {
                if (!user) navigate('/login');
                else setWaitlistModalOpen(true);
              }}
              className="w-full py-2 bg-amber-600/90 hover:bg-amber-500 text-white font-bold text-xs rounded-xl transition-colors shadow-md shadow-amber-950/30 flex items-center justify-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Join Waitlist</span>
            </button>
          </div>
        </div>
      </div>

      {/* Error / Conflict Alert */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-950/80 border border-rose-700/80 text-rose-200 text-xs flex items-center gap-3 animate-fade-in shadow-lg">
          <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          <div className="flex-1">{error}</div>
        </div>
      )}

      {/* Legend */}
      <SeatLegend categoryPricing={show.categoryPricing} />

      {/* Interactive Seat Map */}
      <div className="bg-slate-900/60 border border-slate-800/80 rounded-3xl p-6 sm:p-10 shadow-2xl relative">
        <div className="flex items-center justify-between mb-6 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Ticket className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Live Interactive Seat Map
            </h2>
          </div>
          <div className="text-xs text-slate-400">
            Selected: <strong className="text-white">{selectedSeatIds.length}</strong> seat(s)
          </div>
        </div>

        <SeatGrid
          seats={seats}
          selectedSeatIds={selectedSeatIds}
          onSeatClick={handleSeatClick}
        />
      </div>

      {/* Sticky Hold Timer & Checkout Banner */}
      {holdExpiresAt && heldSeatsList.length > 0 && (
        <HoldTimer
          expiresAt={holdExpiresAt}
          heldSeats={heldSeatsList}
          onExpire={() => {
            setSelectedSeatIds([]);
            setHoldExpiresAt(null);
            setError('Your 10-minute hold has expired and seats have been released.');
          }}
          onProceed={handleProceedToCheckout}
          onRelease={handleReleaseAll}
        />
      )}

      {/* Waitlist Modal */}
      {waitlistModalOpen && (
        <WaitlistModal
          showId={show.id}
          showTitle={show.title}
          categoryPricing={show.categoryPricing}
          initialCategory={waitlistCategory}
          onClose={() => setWaitlistModalOpen(false)}
          onSuccess={() => setWaitlistModalOpen(false)}
        />
      )}
    </div>
  );
};
