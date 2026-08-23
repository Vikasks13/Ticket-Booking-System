import React from 'react';
import { SeatCategory } from '../types';

interface SeatLegendProps {
  categoryPricing?: Record<SeatCategory, number>;
}

export const SeatLegend: React.FC<SeatLegendProps> = ({ categoryPricing }) => {
  return (
    <div className="bg-slate-900/80 backdrop-blur border border-slate-800 rounded-xl p-4 my-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
        {/* Available */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-slate-800 border-2 border-indigo-400 flex items-center justify-center font-bold text-[10px] text-indigo-300">
            A
          </div>
          <div>
            <div className="font-semibold text-slate-200">Available</div>
            <div className="text-[10px] text-slate-400">Click to hold</div>
          </div>
        </div>

        {/* Selected by You */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-emerald-600 border-2 border-emerald-300 text-white flex items-center justify-center font-bold text-[10px] shadow-sm shadow-emerald-500/50">
            ✓
          </div>
          <div>
            <div className="font-semibold text-emerald-300">Held by You</div>
            <div className="text-[10px] text-emerald-500">10-min countdown</div>
          </div>
        </div>

        {/* Held by Others */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-amber-950/80 border border-amber-600/80 text-amber-400 flex items-center justify-center text-[10px]">
            🔒
          </div>
          <div>
            <div className="font-semibold text-amber-400">Held by Others</div>
            <div className="text-[10px] text-amber-600">Pending checkout</div>
          </div>
        </div>

        {/* Offered to Waitlist */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-sky-950/80 border border-sky-500 text-sky-400 flex items-center justify-center text-[10px]">
            ⭐
          </div>
          <div>
            <div className="font-semibold text-sky-300">Waitlist Offer</div>
            <div className="text-[10px] text-sky-500">15-min window</div>
          </div>
        </div>

        {/* Booked */}
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-slate-900 border border-slate-700 text-slate-600 flex items-center justify-center font-bold text-[10px]">
            ✕
          </div>
          <div>
            <div className="font-semibold text-slate-400">Booked</div>
            <div className="text-[10px] text-slate-500">Unavailable</div>
          </div>
        </div>
      </div>

      {/* Category Pricing Tiers */}
      {categoryPricing && (
        <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-center gap-4 text-xs">
          <span className="text-slate-400 font-medium">Category Tiers:</span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-purple-950/50 border border-purple-800/60 text-purple-300">
            <span className="w-2 h-2 rounded-full bg-purple-400" />
            VIP: <strong className="text-white">${categoryPricing.VIP?.toFixed(2) || '0.00'}</strong>
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-950/50 border border-indigo-800/60 text-indigo-300">
            <span className="w-2 h-2 rounded-full bg-indigo-400" />
            Premium: <strong className="text-white">${categoryPricing.PREMIUM?.toFixed(2) || '0.00'}</strong>
          </span>
          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 border border-slate-700 text-slate-300">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            Standard: <strong className="text-white">${categoryPricing.STANDARD?.toFixed(2) || '0.00'}</strong>
          </span>
        </div>
      )}
    </div>
  );
};
