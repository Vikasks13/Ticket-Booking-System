import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { WaitlistOfferDetails } from '../types';
import {
  Clock,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  Ticket,
  Calendar,
  MapPin,
  Sparkles,
} from 'lucide-react';

export const WaitlistOfferPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [offer, setOffer] = useState<WaitlistOfferDetails | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchOffer();
  }, [token]);

  const fetchOffer = async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/waitlist/offer/${token}`);
      if (res.data.success) {
        setOffer(res.data.data);
        setTimeLeft(res.data.data.secondsRemaining || 900);
      }
    } catch (err: any) {
      setError(
        err.response?.data?.message || 'Invalid or expired waitlist offer link.'
      );
    } finally {
      setLoading(false);
    }
  };

  // 15-minute countdown interval
  useEffect(() => {
    if (timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setError('This waitlist offer has expired and has been passed to the next customer.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft]);

  const handleClaimAndCheckout = () => {
    if (!offer) return;

    navigate('/checkout', {
      state: {
        showId: offer.showId,
        seatIds: [offer.seat.id],
        heldSeats: [
          {
            id: offer.seat.id,
            seatCode: offer.seat.seatCode,
            category: offer.category,
            price: offer.seat.price,
            status: 'OFFERED',
          },
        ],
        expiresAt: offer.offerExpiresAt,
        offerToken: token,
      },
    });
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-400">Verifying your exclusive waitlist offer...</p>
      </div>
    );
  }

  if (error || !offer) {
    return (
      <div className="max-w-md mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-950/80 border border-rose-700 text-rose-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-heading font-bold text-white">Offer Expired or Invalid</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          {error || 'This offer link is no longer valid. If an offer expires, the system passes the opportunity to the next customer in the FIFO queue.'}
        </p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-colors"
        >
          Browse Other Events
        </button>
      </div>
    );
  }

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedCountdown = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="max-w-lg mx-auto space-y-6 pb-20 animate-fade-in">
      {/* Top Banner */}
      <div className="rounded-3xl overflow-hidden bg-gradient-to-br from-emerald-950 via-slate-900 to-teal-950 border border-emerald-800/80 p-6 sm:p-8 shadow-2xl text-center space-y-4">
        <div className="inline-flex p-3 bg-emerald-500/20 rounded-2xl border border-emerald-500/40 text-emerald-300">
          <Sparkles className="w-8 h-8" />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
            Exclusive Seat Available!
          </h1>
          <p className="text-xs text-emerald-200 mt-1">
            A cancellation just occurred. You are next in the FIFO waitlist!
          </p>
        </div>

        {/* Live 15-Minute Countdown */}
        <div className="p-4 rounded-2xl bg-black/40 border border-emerald-700/60 inline-flex flex-col items-center justify-center">
          <div className="flex items-center gap-2 text-rose-400">
            <Clock className="w-4 h-4 animate-pulse" />
            <span className="font-heading font-bold text-2xl text-white font-mono">
              {formattedCountdown}
            </span>
          </div>
          <span className="text-[10px] text-slate-400 mt-0.5">
            Strict 15-minute acceptance window
          </span>
        </div>
      </div>

      {/* Offer Details Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Assigned Seat Details
          </div>

          <div className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between">
            <div>
              <div className="font-bold text-white text-base">Seat {offer.seat?.seatCode}</div>
              <div className="text-xs text-emerald-400 font-semibold uppercase">
                {offer.category} Tier
              </div>
            </div>
            <div className="font-heading font-bold text-xl text-emerald-400 font-mono">
              ${offer.seat?.price.toFixed(2)}
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-300 pt-2">
            <div className="font-semibold text-white text-sm">{offer.showTitle}</div>
            <div className="flex items-center gap-2">
              <Calendar className="w-3.5 h-3.5 text-indigo-400" />
              <span>{new Date(offer.showTime).toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 text-purple-400" />
              <span>{offer.venueName}</span>
            </div>
          </div>
        </div>

        {/* CTA Button */}
        <div className="pt-3 border-t border-slate-800">
          <button
            onClick={handleClaimAndCheckout}
            className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-950/40 flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
          >
            <span>Claim & Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
