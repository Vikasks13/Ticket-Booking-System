import React, { useMemo } from 'react';
import { ShowSeat, SeatCategory } from '../types';

interface SeatGridProps {
  seats: ShowSeat[];
  selectedSeatIds: string[];
  onSeatClick: (seat: ShowSeat) => void;
  disabled?: boolean;
}

export const SeatGrid: React.FC<SeatGridProps> = ({
  seats,
  selectedSeatIds,
  onSeatClick,
  disabled = false,
}) => {
  // Group seats by Row Label
  const rows = useMemo(() => {
    const map = new Map<string, ShowSeat[]>();
    for (const seat of seats) {
      if (!map.has(seat.rowLabel)) {
        map.set(seat.rowLabel, []);
      }
      map.get(seat.rowLabel)!.push(seat);
    }
    // Sort seats in each row by seatNumber
    for (const [_, rowSeats] of map.entries()) {
      rowSeats.sort((a, b) => a.seatNumber - b.seatNumber);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [seats]);

  const getCategoryBorder = (category: SeatCategory) => {
    switch (category) {
      case 'VIP':
        return 'border-purple-500/70 shadow-purple-900/30';
      case 'PREMIUM':
        return 'border-indigo-500/70 shadow-indigo-900/30';
      default:
        return 'border-slate-600/70 shadow-slate-900/30';
    }
  };

  return (
    <div className="w-full overflow-x-auto pb-6">
      <div className="min-w-[680px] max-w-4xl mx-auto px-4">
        {/* Stage / Screen Representation */}
        <div className="mb-10 text-center">
          <div className="screen-curve w-3/4 max-w-md mx-auto mb-2" />
          <div className="text-[11px] uppercase tracking-widest font-bold text-indigo-400/80">
            Stage / Screen Direction
          </div>
        </div>

        {/* Seat Grid Rows */}
        <div className="space-y-3.5">
          {rows.map(([rowLabel, rowSeats]) => {
            const rowCategory = rowSeats[0]?.category || 'STANDARD';
            const midIndex = Math.ceil(rowSeats.length / 2);

            return (
              <div key={rowLabel} className="flex items-center justify-center gap-3">
                {/* Left Row Indicator */}
                <div className="w-6 text-center font-bold text-xs text-slate-400">
                  {rowLabel}
                </div>

                {/* Seats with central aisle */}
                <div className="flex items-center gap-2 sm:gap-2.5">
                  {/* Left Section */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {rowSeats.slice(0, midIndex).map((seat) => (
                      <SeatItem
                        key={seat.id}
                        seat={seat}
                        isSelected={selectedSeatIds.includes(seat.id) || seat.isHeldByMe}
                        categoryBorder={getCategoryBorder(seat.category)}
                        onClick={() => onSeatClick(seat)}
                        disabled={disabled}
                      />
                    ))}
                  </div>

                  {/* Center Aisle */}
                  <div className="w-6 sm:w-8 h-4 flex items-center justify-center">
                    <div className="w-1 h-1 rounded-full bg-slate-700" />
                  </div>

                  {/* Right Section */}
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    {rowSeats.slice(midIndex).map((seat) => (
                      <SeatItem
                        key={seat.id}
                        seat={seat}
                        isSelected={selectedSeatIds.includes(seat.id) || seat.isHeldByMe}
                        categoryBorder={getCategoryBorder(seat.category)}
                        onClick={() => onSeatClick(seat)}
                        disabled={disabled}
                      />
                    ))}
                  </div>
                </div>

                {/* Right Row Indicator */}
                <div className="w-6 text-center font-bold text-xs text-slate-400">
                  {rowLabel}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface SeatItemProps {
  seat: ShowSeat;
  isSelected?: boolean;
  categoryBorder: string;
  onClick: () => void;
  disabled: boolean;
}

const SeatItem: React.FC<SeatItemProps> = ({
  seat,
  isSelected,
  categoryBorder,
  onClick,
  disabled,
}) => {
  const isAvailable = seat.status === 'AVAILABLE';
  const isHeldByMe = isSelected;
  const isHeldByOther = seat.status === 'HELD' && !isHeldByMe;
  const isOffered = seat.status === 'OFFERED';
  const isBooked = seat.status === 'BOOKED';

  let seatStyles = 'bg-slate-800 text-slate-200 hover:bg-slate-700 hover:scale-105 active:scale-95 cursor-pointer';
  let badgeContent = seat.seatNumber.toString();

  if (isBooked) {
    seatStyles = 'bg-slate-900/90 text-slate-600 border border-slate-800 cursor-not-allowed opacity-60';
    badgeContent = '✕';
  } else if (isHeldByMe) {
    seatStyles = 'bg-emerald-600 border-2 border-emerald-300 text-white font-bold glow-emerald animate-pulse cursor-pointer';
    badgeContent = '✓';
  } else if (isHeldByOther) {
    seatStyles = 'bg-amber-950/80 border border-amber-600/80 text-amber-400 cursor-not-allowed opacity-80';
    badgeContent = '🔒';
  } else if (isOffered) {
    seatStyles = 'bg-sky-950/80 border border-sky-500 text-sky-300 cursor-not-allowed opacity-80';
    badgeContent = '⭐';
  } else {
    // Available
    seatStyles = `bg-slate-800/90 hover:bg-indigo-600/40 text-slate-200 border ${categoryBorder} hover:border-indigo-400 hover:text-white cursor-pointer`;
  }

  const isClickable = isAvailable || isHeldByMe;

  return (
    <button
      type="button"
      onClick={() => {
        if (isClickable && !disabled) {
          onClick();
        }
      }}
      disabled={!isClickable || disabled}
      title={`Seat ${seat.seatCode} (${seat.category}) - $${seat.price.toFixed(2)} [Status: ${seat.status}]`}
      className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex flex-col items-center justify-center text-[11px] font-semibold transition-all duration-150 shadow-sm ${seatStyles}`}
    >
      <span>{badgeContent}</span>
      {seat.category === 'VIP' && (
        <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-purple-500" />
      )}
    </button>
  );
};
