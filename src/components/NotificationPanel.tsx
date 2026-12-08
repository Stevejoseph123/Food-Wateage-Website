import { useState, useEffect } from 'react';
import { mockDb } from '../data/mockDb';
import { Notification } from '../types';
import { Bell, Mail, Trash2, X, CheckCheck, Eye } from 'lucide-react';

interface NotificationPanelProps {
  userId: string;
  onClose: () => void;
}

export default function NotificationPanel({ userId, onClose }: NotificationPanelProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeTab, setActiveTab] = useState<'notifications' | 'emails'>('notifications');
  const [simulatedEmails, setSimulatedEmails] = useState<{ to: string; subject: string; body: string; sentAt: string }[]>([]);

  const fetchNotifs = () => {
    setNotifications(mockDb.getNotifications(userId));
  };

  useEffect(() => {
    fetchNotifs();
    // Fetch simulated emails from localStorage
    const saved = localStorage.getItem('fr_simulated_emails');
    if (saved) {
      setSimulatedEmails(JSON.parse(saved));
    }

    // Set up local polling or interval to react to new notifications
    const interval = setInterval(() => {
      fetchNotifs();
      const s = localStorage.getItem('fr_simulated_emails');
      if (s) setSimulatedEmails(JSON.parse(s));
    }, 1000);

    return () => clearInterval(interval);
  }, [userId]);

  const handleMarkAsRead = (id: string) => {
    mockDb.markNotificationRead(id);
    fetchNotifs();
  };

  const handleClearAll = () => {
    mockDb.clearNotifications(userId);
    fetchNotifs();
  };

  const handleClearEmails = () => {
    localStorage.removeItem('fr_simulated_emails');
    setSimulatedEmails([]);
  };

  return (
    <div className="absolute right-0 top-16 w-96 max-w-[calc(100vw-32px)] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden flex flex-col max-h-[500px]" style={{ zIndex: 100 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-emerald-600 animate-pulse" />
          <h3 className="font-display font-bold text-slate-800">Alert Center</h3>
        </div>
        <button 
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-100 text-sm font-medium">
        <button
          onClick={() => setActiveTab('notifications')}
          className={`flex-1 py-2.5 text-center transition border-b-2 ${
            activeTab === 'notifications'
              ? 'border-emerald-500 text-emerald-600 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Notifications ({notifications.filter(n => !n.isRead).length})
        </button>
        <button
          onClick={() => setActiveTab('emails')}
          className={`flex-1 py-2.5 text-center transition border-b-2 ${
            activeTab === 'emails'
              ? 'border-emerald-500 text-emerald-600 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Resend Simulator ({simulatedEmails.length})
        </button>
      </div>

      {/* Scrollable Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {activeTab === 'notifications' ? (
          <>
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Bell className="w-10 h-10 text-slate-200 mb-2" />
                <p className="text-sm text-slate-500 font-medium">All caught up!</p>
                <p className="text-xs text-slate-400 mt-1">No alerts to display.</p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-xs text-slate-500">Recent Alerts</span>
                  <button 
                    onClick={handleClearAll}
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 font-semibold transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear All
                  </button>
                </div>
                {notifications.map((notif) => (
                  <div 
                    key={notif.id}
                    className={`p-3 rounded-xl border text-sm transition-all ${
                      notif.isRead 
                        ? 'bg-slate-50/50 border-slate-100 text-slate-600' 
                        : 'bg-emerald-50/40 border-emerald-100/60 shadow-sm text-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <span className="font-semibold text-xs text-slate-800 uppercase tracking-wider">{notif.title}</span>
                      {!notif.isRead && (
                        <button 
                          onClick={() => handleMarkAsRead(notif.id)}
                          title="Mark as Read"
                          className="text-emerald-600 hover:text-emerald-700 p-0.5 rounded transition cursor-pointer"
                        >
                          <CheckCheck className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">{notif.message}</p>
                    <span className="block text-[10px] text-slate-400 mt-2 font-mono">
                      {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </>
            )}
          </>
        ) : (
          <>
            {simulatedEmails.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Mail className="w-10 h-10 text-slate-200 mb-2" />
                <p className="text-sm text-slate-500 font-medium">No Emails Sent Yet</p>
                <p className="text-xs text-slate-400 mt-1">When an action triggers an email, it will appear here simulating Resend.</p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                  <span className="text-xs text-slate-500">SMTP Sandbox Logs</span>
                  <button 
                    onClick={handleClearEmails}
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600 font-semibold transition cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Clear Box
                  </button>
                </div>
                {simulatedEmails.map((email, idx) => (
                  <div key={idx} className="p-3 bg-slate-900 text-slate-300 rounded-xl font-mono text-[10px] leading-relaxed border border-slate-800 shadow">
                    <div className="border-b border-slate-800 pb-1 mb-1 text-slate-400 flex justify-between">
                      <span>TO: <b className="text-emerald-400">{email.to}</b></span>
                      <span>{new Date(email.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-amber-400 font-semibold mb-1">SUBJ: {email.subject}</div>
                    <div className="text-slate-300 whitespace-pre-wrap leading-tight">{email.body}</div>
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Function to simulate sending emails that updates state & notifies user
export const triggerEmailSimulation = (toEmail: string, subject: string, body: string) => {
  const currentEmails = JSON.parse(localStorage.getItem('fr_simulated_emails') || '[]');
  currentEmails.unshift({
    to: toEmail,
    subject,
    body,
    sentAt: new Date().toISOString()
  });
  // Keep last 15 emails
  if (currentEmails.length > 15) currentEmails.pop();
  localStorage.setItem('fr_simulated_emails', JSON.stringify(currentEmails));
};
