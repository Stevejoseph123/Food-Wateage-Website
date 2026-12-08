import { useState, useEffect } from 'react';
import { mockDb, initializeDb } from './data/mockDb';
import { User, UserRole } from './types';
import { LogOut, HeartHandshake, Bell, RefreshCw, Sparkles, User as UserIcon, Settings, Database, CheckCircle, ShieldAlert, Navigation } from 'lucide-react';
import AuthPage from './components/AuthPage';
import DonorPanel from './components/DonorPanel';
import NgoPanel from './components/NgoPanel';
import AdminPanel from './components/AdminPanel';
import NotificationPanel from './components/NotificationPanel';
import HomePage from './components/HomePage';

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'home' | 'auth'>('home');
  const [showNotificationPanel, setShowNotificationPanel] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Fast Switch Menu state
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);

  useEffect(() => {
    initializeDb();
    const user = mockDb.getCurrentUser();
    if (user) {
      setCurrentUser(user);
    }
  }, []);

  // Sync notification unread count regularly
  useEffect(() => {
    if (!currentUser) return;
    const updateUnread = () => {
      const all = mockDb.getNotifications(currentUser.id);
      setUnreadCount(all.filter(n => !n.isRead).length);
    };
    updateUnread();
    const interval = setInterval(updateUnread, 1500);
    return () => clearInterval(interval);
  }, [currentUser]);

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
  };

  const handleLogout = () => {
    if (currentUser) {
      mockDb.addAuditLog(currentUser.id, currentUser.name, currentUser.role, 'USER_LOGOUT', 'Logged out successfully');
    }
    mockDb.setCurrentUser(null);
    setCurrentUser(null);
    setShowNotificationPanel(false);
    setShowProfileDropdown(false);
    setCurrentView('home');
  };

  // Switch role inside developer preview easily
  const handleDevRoleSwitch = (targetRole: UserRole) => {
    const users = mockDb.getUsers();
    // find first approved user with target role
    const found = users.find(u => u.role === targetRole && u.status === 'approved');
    if (found) {
      mockDb.setCurrentUser(found);
      setCurrentUser(found);
      setShowProfileDropdown(false);
      // alert user of successful switch
      mockDb.addNotification(found.id, 'Role Switched', `Instantly logged in as ${found.name} (${found.role}) in developer sandbox mode.`, 'success');
    } else {
      alert(`No approved ${targetRole} users found. Register one first, or verify them in Admin dashboard!`);
    }
  };

  const triggerResetDatabase = () => {
    if (confirm('Restoring default databases deletes current custom listings. Proceed?')) {
      mockDb.resetDatabase();
      const user = mockDb.getCurrentUser();
      if (user) {
        // verify if user still exists
        const exists = mockDb.getUsers().find(u => u.id === user.id);
        if (exists) {
          setCurrentUser(exists);
        } else {
          setCurrentUser(null);
        }
      }
      alert('Database restored successfully.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      
      {!currentUser ? (
        currentView === 'home' ? (
          <HomePage onEnterPortal={() => setCurrentView('auth')} />
        ) : (
          <AuthPage onLoginSuccess={handleLoginSuccess} onBackToHome={() => setCurrentView('home')} />
        )
      ) : (
        <>
          {/* Top Navigation Bar */}
          <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 px-4 sm:px-6 py-3.5 flex items-center justify-between z-40 shadow-xs">
            
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-600 rounded-xl text-white shadow shadow-emerald-600/15">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-base sm:text-lg tracking-tight text-slate-800">FoodRescue</span>
                  <span className="text-[9px] sm:text-[10px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider font-mono">v1.0</span>
                </div>
                <div className="text-[10px] text-slate-400 font-medium hidden sm:block">Redistributing surplus food responsibly</div>
              </div>
            </div>

            {/* Middle Dev sandbox quick switch helper */}
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-800 rounded-full text-xs font-semibold shadow-inner">
              <Database className="w-3.5 h-3.5 text-amber-600" />
              <span>Sandbox Mode:</span>
              <div className="flex gap-1 ml-1.5">
                <button
                  onClick={() => handleDevRoleSwitch('Admin')}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${currentUser.role === 'Admin' ? 'bg-amber-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                >
                  Admin
                </button>
                <button
                  onClick={() => handleDevRoleSwitch('Donor')}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${currentUser.role === 'Donor' ? 'bg-amber-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                >
                  Donor
                </button>
                <button
                  onClick={() => handleDevRoleSwitch('NGO')}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${currentUser.role === 'NGO' ? 'bg-amber-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}
                >
                  NGO
                </button>
              </div>
            </div>

            {/* Right Action Widgets */}
            <div className="flex items-center gap-3 sm:gap-4 relative">
              
              {/* Alert Center Trigger */}
              <button
                onClick={() => setShowNotificationPanel(!showNotificationPanel)}
                className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-100 rounded-xl relative text-slate-500 hover:text-slate-700 transition cursor-pointer"
              >
                <Bell className="w-4.5 h-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white text-[9px] font-black rounded-full flex items-center justify-center animate-bounce shadow">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Profile drop list trigger */}
              <button
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
                className="flex items-center gap-2 cursor-pointer p-1 rounded-xl hover:bg-slate-50 transition border border-transparent hover:border-slate-100"
              >
                <img 
                  src={currentUser.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} 
                  alt={currentUser.name} 
                  className="w-8 h-8 rounded-full object-cover border border-slate-200 shadow-sm"
                  referrerPolicy="no-referrer"
                />
                <div className="text-left hidden sm:block">
                  <div className="text-xs font-bold text-slate-800 truncate max-w-[120px]">{currentUser.name}</div>
                  <div className="text-[9px] font-bold font-mono text-emerald-600 uppercase tracking-wider">{currentUser.role}</div>
                </div>
              </button>

              {/* Notification Sidebar Overlay */}
              {showNotificationPanel && (
                <NotificationPanel userId={currentUser.id} onClose={() => setShowNotificationPanel(false)} />
              )}

              {/* Dropdown Menu */}
              {showProfileDropdown && (
                <div className="absolute right-0 top-14 w-56 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 space-y-1 z-50">
                  
                  {/* Mobile Sandbox Role Swapping section */}
                  <div className="md:hidden p-2 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 mb-1">
                    <div className="text-[9px] font-bold text-amber-700 uppercase tracking-wider mb-1 flex items-center gap-1">
                      <Database className="w-3 h-3" /> Sandbox Role Switch:
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      <button
                        onClick={() => handleDevRoleSwitch('Admin')}
                        className={`py-1 rounded text-[9px] font-extrabold text-center transition ${currentUser.role === 'Admin' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-amber-100'}`}
                      >
                        Admin
                      </button>
                      <button
                        onClick={() => handleDevRoleSwitch('Donor')}
                        className={`py-1 rounded text-[9px] font-extrabold text-center transition ${currentUser.role === 'Donor' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-amber-100'}`}
                      >
                        Donor
                      </button>
                      <button
                        onClick={() => handleDevRoleSwitch('NGO')}
                        className={`py-1 rounded text-[9px] font-extrabold text-center transition ${currentUser.role === 'NGO' ? 'bg-amber-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-100 border border-amber-100'}`}
                      >
                        NGO
                      </button>
                    </div>
                  </div>

                  <button
                    onClick={() => { setShowProfileModal(true); setShowProfileDropdown(false); }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 text-xs font-semibold text-slate-700 rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" /> View Account profile
                  </button>
                  <button
                    onClick={triggerResetDatabase}
                    className="w-full text-left px-3 py-2 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 text-rose-400" /> Factory database reset
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-3 py-2 hover:bg-slate-50 text-xs font-bold text-slate-600 rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-slate-400" /> Sign Out
                  </button>
                </div>
              )}

            </div>

          </header>

          {/* Main Workspace Panels depending on role */}
          <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-8">
            {currentUser.role === 'Admin' && <AdminPanel user={currentUser} />}
            {currentUser.role === 'Donor' && <DonorPanel user={currentUser} />}
            {currentUser.role === 'NGO' && <NgoPanel user={currentUser} />}
          </main>

          {/* Core Footer */}
          <footer className="border-t border-slate-100 py-4 bg-white text-center text-xs text-slate-400 font-mono">
            FoodRescue Platform • Active Session: {currentUser.name} ({currentUser.role})
          </footer>

          {/* USER ACCOUNT PROFILE MODAL */}
          {showProfileModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-100">
                
                <div className="flex justify-between items-start pb-4 border-b border-slate-50">
                  <div>
                    <h3 className="font-display font-bold text-slate-800 text-lg">Verified Account Profile</h3>
                    <p className="text-xs text-slate-400">Security Credentials & Logistics</p>
                  </div>
                  <button 
                    onClick={() => setShowProfileModal(false)}
                    className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-600"
                  >
                    ✕
                  </button>
                </div>

                <div className="py-6 space-y-4">
                  <div className="flex items-center gap-4">
                    <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500 shadow" referrerPolicy="no-referrer" />
                    <div>
                      <h4 className="font-display font-bold text-slate-800 text-base">{currentUser.organizationName}</h4>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase rounded-full">
                          {currentUser.status}
                        </span>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[9px] font-bold uppercase rounded-full">
                          {currentUser.role}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2.5 text-xs text-slate-600 pt-2 border-t border-slate-50">
                    <div>
                      <span className="text-slate-400 font-bold block text-[9px] uppercase">Representative name</span>
                      <span className="text-slate-800 font-medium">{currentUser.name}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block text-[9px] uppercase">Authorized Email</span>
                      <span className="text-slate-800 font-medium">{currentUser.email}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block text-[9px] uppercase">Contact Number</span>
                      <span className="text-slate-800 font-medium">{currentUser.phone}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-bold block text-[9px] uppercase">Base Hub Address</span>
                      <span className="text-slate-800 font-medium">{currentUser.address}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-50 flex justify-end">
                  <button
                    onClick={() => setShowProfileModal(false)}
                    className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer transition shadow"
                  >
                    Close Profile
                  </button>
                </div>

              </div>
            </div>
          )}
        </>
      )}

    </div>
  );
}
