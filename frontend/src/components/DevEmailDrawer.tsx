import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { X, Mail, ExternalLink, RefreshCw, Ticket, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';

interface DevEmailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DevEmailDrawer: React.FC<DevEmailDrawerProps> = ({ isOpen, onClose }) => {
  const [emails, setEmails] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchEmails = async () => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/dev-emails');
      if (res.data.success) {
        setEmails(res.data.data);
      }
    } catch (err) {
      console.error('Failed to load dev email logs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchEmails();
      const interval = setInterval(fetchEmails, 4000);
      return () => clearInterval(interval);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm flex justify-end animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-700 h-full flex flex-col shadow-2xl text-slate-100">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-amber-500/20 text-amber-400 rounded-lg border border-amber-500/30">
              <Mail className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-sm text-white">Simulated Email Logs</h3>
              <p className="text-[10px] text-slate-400">Live outbound emails & magic links</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchEmails}
              disabled={loading}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              title="Refresh logs"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Email List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {emails.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              No emails sent yet. Confirm a booking or trigger a waitlist offer to see emails appear here!
            </div>
          ) : (
            emails.map((email) => (
              <div
                key={email.id}
                className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                      email.type === 'TICKET_CONFIRMATION'
                        ? 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                        : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    }`}
                  >
                    {email.type === 'TICKET_CONFIRMATION' ? 'Ticket Confirmed' : 'Waitlist Offer'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(email.sentAt).toLocaleTimeString()}
                  </span>
                </div>

                <div className="font-semibold text-slate-200">{email.subject}</div>
                <div className="text-slate-400 text-[11px]">To: {email.to}</div>

                {email.payload?.claimUrl && (
                  <div className="pt-2 border-t border-slate-700/80">
                    <Link
                      to={`/waitlist-offer/${email.payload.offerToken}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:text-emerald-300 hover:underline"
                    >
                      <span>Open 15-Min Claim Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
