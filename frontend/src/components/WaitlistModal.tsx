import React, { useState } from 'react';
import { SeatCategory } from '../types';
import { api } from '../api/client';
import { X, Users, CheckCircle, Clock, ArrowRight } from 'lucide-react';

interface WaitlistModalProps {
  showId: string;
  showTitle: string;
  categoryPricing: Record<SeatCategory, number>;
  initialCategory?: SeatCategory;
  onClose: () => void;
  onSuccess: (entry: any) => void;
}

export const WaitlistModal: React.FC<WaitlistModalProps> = ({
  showId,
  showTitle,
  categoryPricing,
  initialCategory = 'PREMIUM',
  onClose,
  onSuccess,
}) => {
  const [category, setCategory] = useState<SeatCategory>(initialCategory);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joinedEntry, setJoinedEntry] = useState<any | null>(null);

  const handleJoin = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post(`/shows/${showId}/waitlist`, { category });
      if (res.data.success) {
        setJoinedEntry(res.data.data);
        onSuccess(res.data.data);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to join waitlist');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl text-slate-100 relative">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-600 to-orange-600 p-5 text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-black/30 hover:bg-black/50 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="inline-flex p-2 bg-white/20 rounded-full mb-2">
            <Users className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-xl font-heading font-bold text-white">Join Waitlist Queue</h2>
          <p className="text-xs text-amber-100 mt-0.5">{showTitle}</p>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          {joinedEntry ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-950 border border-emerald-500 text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="font-heading font-bold text-lg text-white">
                You're #{joinedEntry.position || 1} in Line!
              </h3>
              <p className="text-xs text-slate-300 max-w-xs mx-auto">
                We will email you an exclusive time-limited booking link (valid for 15 mins) as soon as a <strong>{joinedEntry.category}</strong> seat becomes available.
              </p>
              <button
                onClick={onClose}
                className="mt-4 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors"
              >
                Got It
              </button>
            </div>
          ) : (
            <>
              <p className="text-xs text-slate-300 leading-relaxed">
                When an event category sells out, you can join the queue. If any booking in this category is cancelled or expires, the system automatically assigns the seat to the next person in line.
              </p>

              {error && (
                <div className="p-3 rounded-lg bg-rose-950/80 border border-rose-700 text-rose-300 text-xs">
                  {error}
                </div>
              )}

              {/* Category Selector */}
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-2">
                  Select Seat Category to Queue For:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['VIP', 'PREMIUM', 'STANDARD'] as SeatCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`p-3 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center gap-1 transition-all ${
                        category === cat
                          ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-md shadow-indigo-900/30'
                          : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      <span>{cat}</span>
                      <span className="text-[11px] text-emerald-400">
                        ${categoryPricing[cat]?.toFixed(2) || '0.00'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Rule Card */}
              <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 text-[11px] text-slate-400 flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Offers are held strictly for <strong>15 minutes</strong> before passing automatically to the next customer in the FIFO waitlist.
                </span>
              </div>

              {/* Submit button */}
              <div className="pt-2">
                <button
                  onClick={handleJoin}
                  disabled={loading}
                  className="w-full py-3 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-orange-950/40 flex items-center justify-center gap-2 transition-transform active:scale-[0.98] disabled:opacity-50"
                >
                  {loading ? (
                    'Joining Queue...'
                  ) : (
                    <>
                      <span>Join {category} Waitlist</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
