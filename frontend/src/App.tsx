import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { Navbar } from './components/Navbar';
import { DevEmailDrawer } from './components/DevEmailDrawer';
import { HomePage } from './pages/HomePage';
import { ShowDetailsPage } from './pages/ShowDetailsPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CustomerBookingsPage } from './pages/CustomerBookingsPage';
import { WaitlistOfferPage } from './pages/WaitlistOfferPage';
import { OrganiserDashboardPage } from './pages/OrganiserDashboardPage';
import { AdminVenuesPage } from './pages/AdminVenuesPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ShieldCheck, Heart, Github, Zap } from 'lucide-react';

export const App: React.FC = () => {
  const [devDrawerOpen, setDevDrawerOpen] = useState(false);

  return (
    <AuthProvider>
      <SocketProvider>
        <Router>
          <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-indigo-600 selection:text-white">
            {/* Global Navbar */}
            <Navbar onOpenDevDrawer={() => setDevDrawerOpen(true)} />

            {/* Main Application Routes */}
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-8">
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/shows/:id" element={<ShowDetailsPage />} />
                <Route path="/checkout" element={<CheckoutPage />} />
                <Route path="/my-bookings" element={<CustomerBookingsPage />} />
                <Route path="/waitlist-offer/:token" element={<WaitlistOfferPage />} />
                <Route path="/organiser" element={<OrganiserDashboardPage />} />
                <Route path="/admin/venues" element={<AdminVenuesPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Routes>
            </main>

            {/* Simulated Email Log Drawer */}
            <DevEmailDrawer
              isOpen={devDrawerOpen}
              onClose={() => setDevDrawerOpen(false)}
            />

            {/* Footer */}
            <footer className="bg-slate-900/60 border-t border-slate-800 text-xs text-slate-400 py-8 mt-16">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>
                    Production Ticket Booking System — <strong>SELECT ... FOR UPDATE Locking</strong> & <strong>FIFO Waitlist Auto-Offers</strong>
                  </span>
                </div>

                <div className="flex items-center gap-4 text-slate-400">
                  <button
                    onClick={() => setDevDrawerOpen(true)}
                    className="hover:text-amber-300 transition-colors"
                  >
                    View Outbound Emails
                  </button>
                  <span>•</span>
                  <span>Node.js / Express / Prisma / PostgreSQL / Socket.IO / React</span>
                </div>
              </div>
            </footer>
          </div>
        </Router>
      </SocketProvider>
    </AuthProvider>
  );
};

export default App;
