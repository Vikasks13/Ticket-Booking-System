import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { Show, ShowType } from '../types';
import {
  Film,
  Music,
  Calendar,
  MapPin,
  Search,
  Sparkles,
  Ticket,
  Users,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const [shows, setShows] = useState<Show[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('ALL');

  useEffect(() => {
    fetchShows();
  }, [selectedType]);

  const fetchShows = async () => {
    setLoading(true);
    try {
      const params: any = {};
      if (selectedType !== 'ALL') params.type = selectedType;
      if (search) params.search = search;

      const res = await api.get('/shows', { params });
      if (res.data.success) {
        setShows(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load shows', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchShows();
  };

  const filteredShows = shows.filter((s) => {
    if (!search) return true;
    return (
      s.title.toLowerCase().includes(search.toLowerCase()) ||
      s.venue.name.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div className="space-y-10 pb-16">
      {/* Hero Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-950 via-slate-900 to-purple-950 border border-slate-800 p-8 sm:p-12 shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-500/15 via-transparent to-transparent" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
            <Sparkles className="w-3.5 h-3.5" />
            <span>High-Concurrency Real-Time Seating</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Book Live Seats for <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
              Movies & World-Class Concerts
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Choose your exact seats from an interactive live map with millisecond locking, auto-releasing hold timers, and intelligent waitlist auto-offers upon cancellations.
          </p>

          {/* Search & Quick Filters */}
          <form onSubmit={handleSearchSubmit} className="pt-3 flex flex-col sm:flex-row gap-2.5 max-w-xl">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search movies, concerts, or venues..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-3 bg-slate-900/90 border border-slate-700 rounded-xl text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-indigo-900/40"
            >
              Search
            </button>
          </form>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2">
          {['ALL', 'MOVIE', 'CONCERT'].map((type) => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                selectedType === type
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-900/30'
                  : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {type === 'ALL' && <Ticket className="w-3.5 h-3.5" />}
              {type === 'MOVIE' && <Film className="w-3.5 h-3.5" />}
              {type === 'CONCERT' && <Music className="w-3.5 h-3.5" />}
              <span>{type === 'ALL' ? 'All Events' : `${type}S`}</span>
            </button>
          ))}
        </div>

        <div className="text-xs text-slate-400 font-medium">
          Showing <strong>{filteredShows.length}</strong> upcoming shows
        </div>
      </div>

      {/* Show Cards Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-96 rounded-2xl bg-slate-900/60 border border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filteredShows.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800">
          <Ticket className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white">No shows found</h3>
          <p className="text-xs text-slate-400 mt-1">Try adjusting your search or category filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredShows.map((show) => {
            const pricing = show.categoryPricing || ({} as any);
            const lowestPrice = Math.min(
              ...Object.values(pricing).map((p) => Number(p) || 20)
            );
            const isSoldOut = show.isSoldOut || (show.availableSeats !== undefined && show.availableSeats === 0);

            return (
              <div
                key={show.id}
                className="group rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/50 transition-all duration-200 overflow-hidden flex flex-col shadow-lg hover:shadow-indigo-950/20"
              >
                {/* Poster / Backdrop */}
                <div className="relative h-48 bg-slate-950 overflow-hidden">
                  {show.posterUrl ? (
                    <img
                      src={show.posterUrl}
                      alt={show.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-tr from-slate-900 to-indigo-950 text-slate-600">
                      <Film className="w-12 h-12" />
                    </div>
                  )}

                  {/* Badges */}
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-black/60 backdrop-blur-md text-white border border-white/10 flex items-center gap-1">
                      {show.type === 'MOVIE' ? <Film className="w-3 h-3 text-indigo-400" /> : <Music className="w-3 h-3 text-pink-400" />}
                      {show.type}
                    </span>
                  </div>

                  {isSoldOut ? (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[10px] font-bold bg-rose-600/90 text-white shadow-md">
                      Sold Out — Waitlist Open
                    </div>
                  ) : (
                    <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-600/90 text-white shadow-md flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {show.availableSeats} Seats Left
                    </div>
                  )}
                </div>

                {/* Show Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <h3 className="font-heading font-bold text-lg text-white group-hover:text-indigo-300 transition-colors line-clamp-1">
                      {show.title}
                    </h3>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                      {show.description || 'Experience this exclusive live performance.'}
                    </p>
                  </div>

                  <div className="space-y-2 text-xs text-slate-300 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>{new Date(show.startTime).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                      <span className="truncate">{show.venue.name} ({show.venue.city})</span>
                    </div>
                  </div>

                  {/* Footer & CTA */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="text-[10px] text-slate-400">Tickets From</div>
                      <div className="font-heading font-bold text-base text-emerald-400">
                        ${lowestPrice.toFixed(2)}
                      </div>
                    </div>

                    <Link
                      to={`/shows/${show.id}`}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-95 ${
                        isSoldOut
                          ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-md shadow-amber-900/30'
                          : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-900/30'
                      }`}
                    >
                      <span>{isSoldOut ? 'Join Waitlist' : 'Select Seats'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
