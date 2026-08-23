import React, { useEffect, useState } from 'react';
import { Clock, AlertTriangle, ArrowRight, X } from 'lucide-react';
import { ShowSeat } from '../types';

interface HoldTimerProps {
  expiresAt: string | Date;
  heldSeats: ShowSeat[];
  onExpire: () => void;
  onProceed: () => void;
  onRelease: () => void;
}

export const HoldTimer: React.FC<HoldTimerProps> = ({
  expiresAt,
  heldSeats,
  onExpire,
  onProceed,
  onRelease,
}) => {
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [totalDuration, setTotalDuration] = useState<number>(600); // 10 minutes default

  useEffect(() => {
    const expireTime = new Date(expiresAt).getTime();
    const now = Date.now();
    const initialSeconds = Math.max(0, Math.floor((expireTime - now) / 1000));
    setTimeLeft(initialSeconds);
    setTotalDuration((prev) => Math.max(prev, initialSeconds));

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        onExpire();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [expiresAt, onExpire]);

  if (heldSeats.length === 0 || timeLeft <= 0) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

  const isCritical = timeLeft <= 120; // less than 2 minutes
  const progressPercent = Math.max(0, Math.min(100, (timeLeft / totalDuration) * 100));
  const totalAmount = heldSeats.reduce((sum, s) => sum + s.price, 0);

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-700 shadow-2xl p-3 sm:p-4 text-slate-100 transition-all">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
        {/* Left: Seats info and Timer */}
        <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
          <div className="flex items-center gap-2.5">
            <div
              className={`p-2 rounded-xl border flex items-center justify-center ${
                isCritical
                  ? 'bg-rose-950/80 border-rose-600 text-rose-300 animate-pulse'
                  : 'bg-indigo-950/80 border-indigo-600 text-indigo-300'
              }`}
            >
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-heading font-bold text-base text-white">
                  {formattedTime}
                </span>
                <span className="text-xs text-slate-400">remaining to pay</span>
              </div>
              <div className="text-xs text-slate-300 flex items-center gap-1.5 mt-0.5">
                <span>Held Seats:</span>
                <strong className="text-indigo-300 font-semibold">
                  {heldSeats.map((s) => s.seatCode).join(', ')}
                </strong>
              </div>
            </div>
          </div>

          {/* Price Summary */}
          <div className="sm:pl-4 sm:border-l sm:border-slate-800 text-right sm:text-left">
            <div className="text-[11px] text-slate-400 uppercase tracking-wide">Total</div>
            <div className="font-heading font-bold text-base text-emerald-400">
              ${totalAmount.toFixed(2)}
            </div>
          </div>
        </div>

        {/* Progress Bar (Visible on larger screens) */}
        <div className="hidden lg:block w-48 bg-slate-800 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ${
              isCritical ? 'bg-rose-500' : 'bg-indigo-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto justify-end">
          <button
            onClick={onRelease}
            className="px-3 py-2 text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 rounded-lg transition-colors flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            Cancel Hold
          </button>

          <button
            onClick={onProceed}
            className="flex-1 sm:flex-initial px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-sm font-bold rounded-xl shadow-lg shadow-emerald-900/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>Proceed to Checkout</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
