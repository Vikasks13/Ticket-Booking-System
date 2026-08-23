import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { Venue } from '../types';
import { Layers, Plus, MapPin, Building, X, CheckCircle2, Ticket } from 'lucide-react';

export const AdminVenuesPage: React.FC = () => {
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [totalRows, setTotalRows] = useState(6);
  const [totalColumns, setTotalColumns] = useState(10);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchVenues = async () => {
    setLoading(true);
    try {
      const res = await api.get('/venues');
      if (res.data.success) {
        setVenues(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load venues', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVenues();
  }, []);

  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await api.post('/venues', {
        name,
        address,
        city,
        totalRows: Number(totalRows),
        totalColumns: Number(totalColumns),
      });

      if (res.data.success) {
        setModalOpen(false);
        setName('');
        setAddress('');
        setCity('');
        await fetchVenues();
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create venue');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
            Admin Venue & Seat Layout Manager
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Configure reusable venue templates with custom row × column seat grids
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-indigo-950/40 flex items-center gap-2 transition-transform active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Venue Layout</span>
        </button>
      </div>

      {/* Venues Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-400">Loading venue layouts...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {venues.map((v) => {
            const totalCapacity = v.totalRows * v.totalColumns;
            return (
              <div
                key={v.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl hover:border-indigo-500/50 transition-all"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-lg text-white">
                        {v.name}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <MapPin className="w-3.5 h-3.5 text-purple-400" />
                        <span>{v.address}, {v.city}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Layout Specifications */}
                <div className="grid grid-cols-3 gap-3 text-xs bg-slate-800/50 p-4 rounded-xl border border-slate-700/50">
                  <div>
                    <div className="text-slate-400 text-[10px]">Grid Rows</div>
                    <div className="font-bold text-white font-mono mt-0.5">
                      {v.totalRows} (A - {String.fromCharCode(64 + v.totalRows)})
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">Columns / Row</div>
                    <div className="font-bold text-white font-mono mt-0.5">
                      {v.totalColumns}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-400 text-[10px]">Total Capacity</div>
                    <div className="font-bold text-emerald-400 font-mono mt-0.5">
                      {totalCapacity} Seats
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800">
                  <div className="flex items-center gap-1">
                    <Ticket className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Associated with <strong>{v._count?.shows || 0}</strong> shows</span>
                  </div>
                  <span className="text-[11px] text-emerald-400 font-medium">
                    Layout Active
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Venue Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full overflow-hidden shadow-2xl text-slate-100 relative">
            <div className="p-5 bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-between">
              <h3 className="font-heading font-bold text-base text-white">Create Venue Template</h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-full bg-black/20 hover:bg-black/40 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVenue} className="p-6 space-y-4 text-xs">
              {error && (
                <div className="p-3 bg-rose-950/80 border border-rose-700 text-rose-200 rounded-xl">
                  {error}
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-300 mb-1">Venue Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Royal Albert Hall / IMAX Auditorium 1"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">City</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. London"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Address</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kensington Gore"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Total Rows (A-Z)</label>
                  <input
                    type="number"
                    min="1"
                    max="26"
                    required
                    value={totalRows}
                    onChange={(e) => setTotalRows(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-medium text-slate-300 mb-1">Seats Per Row</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    required
                    value={totalColumns}
                    onChange={(e) => setTotalColumns(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-800/60 rounded-xl text-[11px] text-slate-400">
                This will automatically generate <strong>{totalRows * totalColumns}</strong> physical seats categorized into VIP (Front 2 rows), Premium (Next 3 rows), and Standard.
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-colors"
                >
                  {saving ? 'Generating Seat Grid...' : 'Save Venue & Generate Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
