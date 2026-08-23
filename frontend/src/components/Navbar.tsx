import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  Ticket,
  Film,
  Calendar,
  Layers,
  BarChart3,
  UserCheck,
  LogOut,
  LogIn,
  ChevronDown,
  Sparkles,
  Wifi,
  WifiOff,
  Inbox,
} from 'lucide-react';

interface NavbarProps {
  onOpenDevDrawer?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenDevDrawer }) => {
  const { user, logout, switchUser, demoUsers } = useAuth();
  const { connected } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="p-2 bg-gradient-to-tr from-indigo-600 to-purple-600 rounded-xl shadow-md group-hover:scale-105 transition-transform">
                <Ticket className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="font-heading font-bold text-lg tracking-tight text-white flex items-center gap-1.5">
                  TicketMasterpiece
                  <span className="text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    Live
                  </span>
                </span>
                <span className="text-[11px] text-slate-400">Movies & Concerts</span>
              </div>
            </Link>

            {/* Main Navigation Links */}
            <div className="hidden md:flex items-center gap-1">
              <Link
                to="/"
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive('/')
                    ? 'bg-slate-800 text-indigo-400'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                Browse Events
              </Link>

              {user && (
                <Link
                  to="/my-bookings"
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive('/my-bookings')
                      ? 'bg-slate-800 text-indigo-400'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  My Bookings
                </Link>
              )}

              {user && (user.role === 'ORGANISER' || user.role === 'ADMIN') && (
                <Link
                  to="/organiser"
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                    isActive('/organiser')
                      ? 'bg-slate-800 text-indigo-400'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <BarChart3 className="w-4 h-4 text-purple-400" />
                  Organiser Hub
                </Link>
              )}

              {user && user.role === 'ADMIN' && (
                <Link
                  to="/admin/venues"
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition-colors ${
                    isActive('/admin/venues')
                      ? 'bg-slate-800 text-indigo-400'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Layers className="w-4 h-4 text-emerald-400" />
                  Venues & Layouts
                </Link>
              )}
            </div>
          </div>

          {/* Right Action Bar */}
          <div className="flex items-center gap-3">
            {/* Realtime WebSocket Connection Pill */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                connected
                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/50'
                  : 'bg-rose-950/60 text-rose-300 border-rose-800/50'
              }`}
              title={connected ? 'Realtime WebSocket Active' : 'WebSocket Disconnected'}
            >
              {connected ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Realtime Sync</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-rose-400" />
                  <span>Offline</span>
                </>
              )}
            </div>

            {/* Dev Simulated Email Inbox Button */}
            {onOpenDevDrawer && (
              <button
                onClick={onOpenDevDrawer}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium rounded-lg border border-slate-700 transition-colors"
                title="View Simulated Emails & Waitlist Magic Links"
              >
                <Inbox className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">Emails Log</span>
              </button>
            )}

            {/* Demo Quick-Switcher Dropdown */}
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950/60 hover:bg-indigo-900/60 border border-indigo-700/50 rounded-lg text-xs font-medium text-indigo-200 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span className="hidden sm:inline">Switch Role:</span>
                <span className="font-semibold text-white">
                  {user ? `${user.role} (${user.name.split(' ')[0]})` : 'Guest'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-indigo-300 ml-0.5" />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 z-50">
                  <div className="px-3 py-2 text-xs font-semibold text-slate-400 border-b border-slate-800">
                    Switch Active Demo Profile
                  </div>
                  <div className="py-1 space-y-1">
                    {demoUsers.map((dUser) => {
                      const isCurrent = user?.id === dUser.id;
                      let roleBadgeColor = 'bg-slate-800 text-slate-300';
                      if (dUser.role === 'ADMIN') roleBadgeColor = 'bg-rose-950 text-rose-300 border border-rose-800';
                      if (dUser.role === 'ORGANISER') roleBadgeColor = 'bg-purple-950 text-purple-300 border border-purple-800';
                      if (dUser.role === 'CUSTOMER') roleBadgeColor = 'bg-emerald-950 text-emerald-300 border border-emerald-800';

                      return (
                        <button
                          key={dUser.id}
                          onClick={async () => {
                            await switchUser(dUser);
                            setDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between transition-colors ${
                            isCurrent ? 'bg-indigo-600/30 text-indigo-200 border border-indigo-500/50' : 'hover:bg-slate-800 text-slate-200'
                          }`}
                        >
                          <div>
                            <div className="font-medium text-white">{dUser.name}</div>
                            <div className="text-[10px] text-slate-400">{dUser.email}</div>
                          </div>
                          <span className={`px-2 py-0.5 text-[10px] font-bold rounded ${roleBadgeColor}`}>
                            {dUser.role}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Auth Buttons */}
            {user ? (
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
                >
                  Log In
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
