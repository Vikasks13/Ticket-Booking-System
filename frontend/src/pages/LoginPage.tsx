import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Ticket, LogIn, Sparkles, UserCheck, Shield, Users } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, demoUsers } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (userEmail: string, role: string) => {
    setLoading(true);
    let pwd = 'customer123';
    if (role === 'ADMIN') pwd = 'admin123';
    if (role === 'ORGANISER') pwd = 'organiser123';

    try {
      await login(userEmail, pwd);
      navigate('/');
    } catch (err: any) {
      setError('Quick login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 bg-indigo-600 rounded-2xl shadow-lg shadow-indigo-900/40 text-white mb-2">
          <Ticket className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-extrabold text-white font-heading">
          Welcome to TicketMasterpiece
        </h1>
        <p className="text-xs text-slate-400">
          Sign in to book seats, manage passes, and track waitlists
        </p>
      </div>

      {/* Quick 1-Click Demo Profiles */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-xl">
        <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>1-Click Demo Sign-in:</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleQuickLogin('john.doe@gmail.com', 'CUSTOMER')}
            className="p-2.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-800/80 text-emerald-300 text-xs font-semibold flex flex-col items-center gap-1 transition-colors"
          >
            <Users className="w-4 h-4 text-emerald-400" />
            <span>Customer</span>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin('organiser@tickets.com', 'ORGANISER')}
            className="p-2.5 rounded-xl bg-purple-950/60 hover:bg-purple-900/60 border border-purple-800/80 text-purple-300 text-xs font-semibold flex flex-col items-center gap-1 transition-colors"
          >
            <UserCheck className="w-4 h-4 text-purple-400" />
            <span>Organiser</span>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin('admin@tickets.com', 'ADMIN')}
            className="p-2.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/60 border border-rose-800/80 text-rose-300 text-xs font-semibold flex flex-col items-center gap-1 transition-colors"
          >
            <Shield className="w-4 h-4 text-rose-400" />
            <span>Admin</span>
          </button>
        </div>
      </div>

      {/* Standard Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4 shadow-xl">
        {error && (
          <div className="p-3 bg-rose-950/80 border border-rose-700 text-rose-200 text-xs rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-slate-300 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. user@example.com"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-300 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl shadow-lg transition-transform active:scale-[0.98]"
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </button>
          </div>
        </form>

        <div className="text-center pt-2 text-xs text-slate-400 border-t border-slate-800">
          Don't have an account?{' '}
          <Link to="/register" className="text-indigo-400 font-bold hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
};
