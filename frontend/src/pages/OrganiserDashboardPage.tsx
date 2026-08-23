import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Venue } from '../types';
import {
  BarChart3,
  DollarSign,
  Ticket,
  TrendingUp,
  XCircle,
  Users,
  Plus,
  Calendar,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';

export const OrganiserDashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any | null>(null);
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // New Show Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<'MOVIE' | 'CONCERT'>('MOVIE');
  const [venueId, setVenueId] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [vipPrice, setVipPrice] = useState('80');
  const [premiumPrice, setPremiumPrice] = useState('45');
  const [standardPrice, setStandardPrice] = useState('25');
  const [posterUrl, setPosterUrl] = useState('https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, venuesRes] = await Promise.all([
        api.get('/analytics/organiser-summary'),
        api.get('/venues'),
      ]);

      if (analyticsRes.data.success) {
        setStats(analyticsRes.data.data);
      }
      if (venuesRes.data.success) {
        setVenues(venuesRes.data.data);
        if (venuesRes.data.data.length > 0) {
          setVenueId(venuesRes.data.data[0].id);
        }
      }
    } catch (err) {
      console.error('Failed to load organiser analytics', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleCreateShow = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);

    try {
      const res = await api.post('/shows', {
        title,
        description,
        type,
        posterUrl,
        venueId,
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        categoryPricing: {
          VIP: parseFloat(vipPrice),
          PREMIUM: parseFloat(premiumPrice),
          STANDARD: parseFloat(standardPrice),
        },
      });

      if (res.data.success) {
        setCreateModalOpen(false);
        setTitle('');
        setDescription('');
        await fetchDashboardData();
      }
    } catch (err: any) {
      setCreateError(err.response?.data?.message || 'Failed to create show');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-3 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-slate-400">Loading organiser metrics & revenue analytics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
            Organiser Revenue & Performance Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Real-time seat occupancy, revenue breakdown by tier, and waitlist conversion stats
          </p>
        </div>

        <button
          onClick={() => setCreateModalOpen(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-950/40 flex items-center gap-2 transition-transform active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Create New Event</span>
        </button>
      </div>

      {/* Top 4 KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Total Revenue</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-xl">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-extrabold text-white font-mono">
            ${stats?.totalRevenue?.toFixed(2) || '0.00'}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Across all shows & categories</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Tickets Sold</span>
            <div className="p-2 bg-indigo-500/10 text-indigo-400 rounded-xl">
              <Ticket className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-extrabold text-white font-mono">
            {stats?.totalBookedSeats || 0}
            <span className="text-sm font-normal text-slate-400 ml-1">
              / {stats?.totalCapacity || 0}
            </span>
          </div>
          <div className="text-[11px] text-indigo-400">
            Occupancy Rate: <strong>{stats?.overallOccupancy || 0}%</strong>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Cancellations / Refunds</span>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-xl">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-extrabold text-white font-mono">
            {stats?.totalCancelledBookings || 0}
          </div>
          <div className="text-[11px] text-slate-400">
            Seats immediately reassigned to waitlist
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-2 shadow-lg">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Waitlist Conversions</span>
            <div className="p-2 bg-purple-500/10 text-purple-400 rounded-xl">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-heading font-extrabold text-white font-mono">
            {stats?.waitlistConversionRate || 0}%
          </div>
          <div className="text-[11px] text-purple-400">
            15-minute offer acceptance efficiency
          </div>
        </div>
      </div>

      {/* Category Breakdown Cards */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
        <h2 className="font-heading font-bold text-base text-white">
          Revenue by Seat Category Tier
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Object.entries(stats?.categoryBreakdown || {}).map(([cat, data]: [string, any]) => (
            <div
              key={cat}
              className="p-4 rounded-xl bg-slate-800/60 border border-slate-700/60 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-indigo-300 uppercase tracking-wider">
                  {cat} Tier
                </span>
                <span className="text-[11px] text-slate-400 font-mono">
                  {data.ticketsSold} sold
                </span>
              </div>
              <div className="font-heading font-bold text-xl text-emerald-400 font-mono">
                ${data.revenue?.toFixed(2)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Shows Performance Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800">
          <h2 className="font-heading font-bold text-base text-white">
            Individual Show Performance & Live Status
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-slate-400 uppercase font-semibold text-[10px] border-b border-slate-800">
              <tr>
                <th className="p-4">Event Title</th>
                <th className="p-4">Venue</th>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Occupancy</th>
                <th className="p-4">Revenue</th>
                <th className="p-4">Waitlist (Active/Offered)</th>
                <th className="p-4">Cancellations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {stats?.shows?.map((show: any) => (
                <tr key={show.showId} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-4 font-bold text-white">{show.title}</td>
                  <td className="p-4 text-slate-400">{show.venueName}</td>
                  <td className="p-4 text-slate-400">
                    {new Date(show.startTime).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-indigo-500 h-full rounded-full"
                          style={{ width: `${show.occupancyRate}%` }}
                        />
                      </div>
                      <span className="font-bold text-white">{show.occupancyRate}%</span>
                    </div>
                  </td>
                  <td className="p-4 font-mono font-bold text-emerald-400">
                    ${show.revenue.toFixed(2)}
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-semibold">
                      {show.waitlistStats?.waiting || 0} waiting / {show.waitlistStats?.offered || 0} offered
                    </span>
                  </td>
                  <td className="p-4 text-rose-400 font-bold">{show.cancellations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create New Show Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl text-slate-100 relative">
            <div className="p-5 bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-between">
              <h3 className="font-heading font-bold text-base text-white">Create New Event / Show</h3>
              <button
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-full bg-black/20 hover:bg-black/40 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShow} className="p-6 space-y-4 text-xs">
              {createError && (
                <div className="p-3 bg-rose-950/80 border border-rose-700 text-rose-200 rounded-xl">
                  {createError}
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-300 mb-1">Event Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Taylor Swift Eras Tour or Dune IMAX"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Event Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="MOVIE">Movie</option>
                    <option value="CONCERT">Concert</option>
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1">Venue Layout</label>
                  <select
                    value={venueId}
                    onChange={(e) => setVenueId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                  >
                    {venues.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.totalRows * v.totalColumns} seats)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Start Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1">End Date & Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Category Pricing */}
              <div>
                <label className="block font-medium text-slate-300 mb-1">
                  Pricing by Category ($)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <span className="text-[10px] text-purple-400">VIP</span>
                    <input
                      type="number"
                      value={vipPrice}
                      onChange={(e) => setVipPrice(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-indigo-400">Premium</span>
                    <input
                      type="number"
                      value={premiumPrice}
                      onChange={(e) => setPremiumPrice(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400">Standard</span>
                    <input
                      type="number"
                      value={standardPrice}
                      onChange={(e) => setStandardPrice(e.target.value)}
                      className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-colors"
                >
                  {creating ? 'Instantiating Show Seats...' : 'Publish Show & Instantiate Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
