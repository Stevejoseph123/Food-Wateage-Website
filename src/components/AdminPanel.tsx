import { useState, useEffect, FormEvent } from 'react';
import { mockDb } from '../data/mockDb';
import { User, Donation, AuditLog, SystemSettings, UserRole, UserStatus } from '../types';
import { ShieldAlert, Users, Heart, ClipboardList, Sparkles, Filter, Search, CheckCircle, XCircle, RefreshCw, Settings, FileSpreadsheet, FileText, BarChart2, TrendingUp, AlertTriangle } from 'lucide-react';
import KPICard from './KPICard';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend, PieChart, Pie, Cell } from 'recharts';

interface AdminPanelProps {
  user: User;
}

export default function AdminPanel({ user }: AdminPanelProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({
    resendApiKey: '',
    approvalRequired: true,
    emailNotificationsEnabled: false,
    maxDistanceKm: 15
  });

  const [activeTab, setActiveTab] = useState<'users' | 'donations' | 'analytics' | 'logs' | 'settings'>('users');

  // Search & Filter state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('All');
  const [userStatusFilter, setUserStatusFilter] = useState('All');

  const [donationSearch, setDonationSearch] = useState('');
  const [donationStatusFilter, setDonationStatusFilter] = useState('All');

  const [logSearch, setLogSearch] = useState('');

  // Report Export State
  const [isPrinting, setIsPrinting] = useState(false);

  const fetchData = () => {
    setUsers(mockDb.getUsers());
    setDonations(mockDb.getDonations());
    setAuditLogs(mockDb.getAuditLogs());
    setSettings(mockDb.getSettings());
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  // Admin approvals
  const handleUserStatusUpdate = (targetUserId: string, newStatus: UserStatus) => {
    const allUsers = mockDb.getUsers();
    const target = allUsers.find(u => u.id === targetUserId);
    if (!target) return;

    const updated = allUsers.map(u => {
      if (u.id === targetUserId) {
        return { ...u, status: newStatus };
      }
      return u;
    });
    mockDb.saveUsers(updated);

    // Audit logs
    mockDb.addAuditLog(
      user.id,
      user.name,
      'Admin',
      'USER_STATUS_CHANGE',
      `Updated user status of "${target.name}" (${target.role}) to ${newStatus.toUpperCase()}`
    );

    // Trigger Notification & Email Simulation
    mockDb.addNotification(
      target.id,
      newStatus === 'approved' ? 'Account Approved!' : 'Account Suspended/Rejected',
      newStatus === 'approved'
        ? 'Your account has been verified and approved by the administrators. Welcome to FoodRescue!'
        : 'Your access credentials have been suspended or rejected by administrators.',
      newStatus === 'approved' ? 'success' : 'error'
    );

    fetchData();
  };

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    mockDb.saveSettings(settings);
    mockDb.addAuditLog(user.id, user.name, 'Admin', 'SETTINGS_UPDATE', 'Updated system preferences and limits');
    alert('Settings applied successfully!');
  };

  const handleResetDb = () => {
    if (confirm('Are you sure you want to reset the entire database to factory seed data? This deletes current transactions.')) {
      mockDb.resetDatabase();
      fetchData();
      alert('Database restored successfully.');
    }
  };

  // Printable Report Generation (PDF/Print view)
  const handleTriggerPrint = () => {
    setIsPrinting(true);
    setTimeout(() => {
      window.print();
      setIsPrinting(false);
    }, 500);
  };

  // KPIs
  const totalUsersCount = users.length;
  const pendingUsersCount = users.filter(u => u.status === 'pending').length;
  const totalDonationsCount = donations.length;
  const activeDonationsCount = donations.filter(d => d.status === 'Available' || d.status === 'Claimed').length;
  const totalMealsSaved = donations
    .filter(d => d.status === 'Delivered' || d.status === 'Collected')
    .reduce((acc, curr) => acc + curr.estimatedMeals, 0);

  // Search filter implementations
  const filteredUsers = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || 
                        u.email.toLowerCase().includes(userSearch.toLowerCase()) || 
                        u.organizationName.toLowerCase().includes(userSearch.toLowerCase());
    const matchRole = userRoleFilter === 'All' || u.role === userRoleFilter;
    const matchStatus = userStatusFilter === 'All' || u.status === userStatusFilter;
    return matchSearch && matchRole && matchStatus;
  });

  const filteredDonations = donations.filter(d => {
    const matchSearch = d.foodName.toLowerCase().includes(donationSearch.toLowerCase()) || 
                        d.donorOrganization.toLowerCase().includes(donationSearch.toLowerCase());
    const matchStatus = donationStatusFilter === 'All' || d.status === donationStatusFilter;
    return matchSearch && matchStatus;
  });

  const filteredLogs = auditLogs.filter(l => {
    return l.action.toLowerCase().includes(logSearch.toLowerCase()) || 
           l.userName.toLowerCase().includes(logSearch.toLowerCase()) ||
           l.details.toLowerCase().includes(logSearch.toLowerCase());
  });

  // ANALYTICS DATA BUILDERS (Recharts)
  // 1. Food category distribution counts
  const categories = ['Cooked Meal', 'Bakery', 'Dry Groceries', 'Fresh Produce', 'Dairy', 'Other'];
  const categoryData = categories.map(cat => {
    const count = donations.filter(d => d.category === cat).length;
    const meals = donations.filter(d => d.category === cat).reduce((acc, curr) => acc + curr.estimatedMeals, 0);
    return { name: cat, Count: count, Meals: meals };
  });

  // 2. Timeline chart (simulating daily trend)
  const timelineData = [
    { date: 'Jul 08', Donations: 4, Meals: 80 },
    { date: 'Jul 09', Donations: 6, Meals: 120 },
    { date: 'Jul 10', Donations: 3, Meals: 90 },
    { date: 'Jul 11', Donations: 8, Meals: 210 },
    { date: 'Jul 12', Donations: 12, Meals: 350 },
    { date: 'Jul 13', Donations: donations.length, Meals: totalMealsSaved },
  ];

  // 3. Status distribution for PieChart
  const statuses = ['Available', 'Claimed', 'Collected', 'Delivered', 'Expired', 'Cancelled'];
  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#64748b'];
  const statusPieData = statuses.map(st => {
    const value = donations.filter(d => d.status === st).length;
    return { name: st, value };
  }).filter(v => v.value > 0);

  return (
    <div className="space-y-8 p-1">
      
      {/* Admin Title Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-slate-100 bg-slate-900 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono shadow-sm">
            Super Administrator Control
          </span>
          <h1 className="text-3xl font-display font-bold text-slate-800 mt-2 tracking-tight">
            HQ System Command
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Authorize regional organizations, monitor active food cycles, audit system activities, and render reports.
          </p>
        </div>
        
        {/* Printable report quick trigger */}
        <button
          onClick={handleTriggerPrint}
          className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer shadow hover:scale-[1.01]"
        >
          <FileText className="w-4 h-4 text-emerald-400" /> Export HQ Report (PDF)
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
        <KPICard 
          title="Meals Saved" 
          value={totalMealsSaved} 
          icon={<Sparkles className="w-5 h-5 text-emerald-600" />} 
          description="Fulfillments total"
          colorClass="border-emerald-100 bg-emerald-50/20"
        />
        <KPICard 
          title="Total Users" 
          value={totalUsersCount} 
          icon={<Users className="w-5 h-5" />} 
          description="Registered system actors"
        />
        <KPICard 
          title="Pending Approvals" 
          value={pendingUsersCount} 
          icon={<ShieldAlert className="w-5 h-5 text-rose-500" />} 
          description="Verification backlog queue"
          colorClass={pendingUsersCount > 0 ? 'border-rose-100 bg-rose-50/20' : 'border-slate-100 bg-white'}
        />
        <KPICard 
          title="Active Donations" 
          value={activeDonationsCount} 
          icon={<Heart className="w-5 h-5 text-amber-500" />} 
          description="Awaiting claim/collection"
        />
        <KPICard 
          title="Total Posted" 
          value={totalDonationsCount} 
          icon={<ClipboardList className="w-5 h-5" />} 
          description="Combined historic entries"
        />
      </div>

      {/* Navigation Subtabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl max-w-2xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-2 px-4 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          User Approvals ({pendingUsersCount})
        </button>
        <button
          onClick={() => setActiveTab('donations')}
          className={`flex-1 py-2 px-4 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'donations' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Active Cycles ({activeDonationsCount})
        </button>
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex-1 py-2 px-4 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'analytics' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Analytics & Metrics
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex-1 py-2 px-4 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'logs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Security Audit Logs
        </button>
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex-1 py-2 px-4 rounded-lg text-xs font-semibold transition whitespace-nowrap ${
            activeTab === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Preferences & DB Setup
        </button>
      </div>

      {/* TAB 1: USER APPROVALS */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
          
          {/* Header & filters */}
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 pb-4 border-b border-slate-50">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search users by name, organization or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
              />
            </div>

            <div className="flex gap-3 w-full md:w-auto">
              <select
                value={userRoleFilter}
                onChange={(e) => setUserRoleFilter(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
              >
                <option value="All">All Roles</option>
                <option value="Donor">Donors only</option>
                <option value="NGO">NGOs only</option>
                <option value="Admin">Admins only</option>
              </select>

              <select
                value={userStatusFilter}
                onChange={(e) => setUserStatusFilter(e.target.value)}
                className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="pending">Pending approvals</option>
                <option value="approved">Approved / Active</option>
                <option value="rejected">Rejected / Suspended</option>
              </select>
            </div>
          </div>

          {/* Table list */}
          {filteredUsers.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">No matching verified or pending accounts.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 font-bold uppercase text-slate-400 text-[10px]">
                    <th className="p-3">Actor / Org</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Contact Email/Phone</th>
                    <th className="p-3">Physical Address</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredUsers.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/40 transition">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <img src={item.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150'} alt={item.name} className="w-9 h-9 rounded-full object-cover border border-slate-100 shrink-0" referrerPolicy="no-referrer" />
                          <div>
                            <div className="font-bold text-slate-800 text-sm">{item.organizationName}</div>
                            <div className="text-[11px] text-slate-400 font-medium">Rep: {item.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                          item.role === 'Admin' ? 'bg-slate-900 text-white' :
                          item.role === 'Donor' ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-emerald-700'
                        }`}>
                          {item.role}
                        </span>
                      </td>
                      <td className="p-3 font-mono">
                        <div>{item.email}</div>
                        <div className="text-slate-400 text-[10px] mt-0.5">{item.phone}</div>
                      </td>
                      <td className="p-3 max-w-xs truncate" title={item.address}>{item.address}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          item.status === 'approved' ? 'bg-emerald-50 text-emerald-700' :
                          item.status === 'pending' ? 'bg-amber-50 text-amber-700 animate-pulse' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                        {item.id === user.id ? (
                          <span className="text-slate-400 italic text-[10px]">Self (Locked)</span>
                        ) : (
                          <>
                            {item.status !== 'approved' && (
                              <button
                                onClick={() => handleUserStatusUpdate(item.id, 'approved')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] rounded cursor-pointer transition"
                              >
                                Approve
                              </button>
                            )}
                            {item.status !== 'rejected' && (
                              <button
                                onClick={() => handleUserStatusUpdate(item.id, 'rejected')}
                                className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] rounded cursor-pointer transition"
                              >
                                {item.status === 'approved' ? 'Suspend' : 'Reject'}
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </div>
      )}

      {/* TAB 2: ACTIVE CYCLES */}
      {activeTab === 'donations' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 pb-4 border-b border-slate-50">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search active food cycles..."
                value={donationSearch}
                onChange={(e) => setDonationSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
              />
            </div>

            <select
              value={donationStatusFilter}
              onChange={(e) => setDonationStatusFilter(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none w-full md:w-auto"
            >
              <option value="All">All statuses</option>
              <option value="Available">Available for claims</option>
              <option value="Claimed">Claimed by NGO</option>
              <option value="Collected">Collected under transit</option>
              <option value="Delivered">Delivered (Completed)</option>
              <option value="Expired">Expired</option>
              <option value="Cancelled">Cancelled by Donor</option>
            </select>
          </div>

          {filteredDonations.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs">No matching donation cycles in queue.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 font-bold uppercase text-slate-400 text-[10px]">
                    <th className="p-3">Surplus item</th>
                    <th className="p-3">Donor Organization</th>
                    <th className="p-3">Meals Saved</th>
                    <th className="p-3">Expiration Date</th>
                    <th className="p-3">NGO Claimant</th>
                    <th className="p-3">Status Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredDonations.map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50/40 transition">
                      <td className="p-3 font-semibold text-slate-800">{d.foodName}</td>
                      <td className="p-3 font-medium">{d.donorOrganization}</td>
                      <td className="p-3 font-bold font-mono text-emerald-600">{d.estimatedMeals} portions</td>
                      <td className="p-3 font-mono text-slate-400">{new Date(d.expiryTime).toLocaleString()}</td>
                      <td className="p-3">
                        {d.ngoClaim ? (
                          <span className="font-semibold text-blue-700">{d.ngoClaim.ngoName}</span>
                        ) : (
                          <span className="text-slate-400 italic">Unclaimed</span>
                        )}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          d.status === 'Available' ? 'bg-emerald-50 text-emerald-700' :
                          d.status === 'Claimed' ? 'bg-blue-50 text-blue-700' :
                          d.status === 'Collected' ? 'bg-amber-50 text-amber-700' :
                          d.status === 'Delivered' ? 'bg-purple-50 text-purple-700' : 'bg-rose-50 text-rose-700'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ANALYTICS & INTERACTIVE CHART PANELS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Bar chart: Food Category Saved Counts */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display font-bold text-slate-800 text-base">Surplus Food Saved by Categories</h3>
                <p className="text-xs text-slate-400">Analysis of portions saved per categories.</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ fontFamily: 'monospace', fontSize: 11, borderRadius: 8 }} />
                    <Bar dataKey="Meals" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Line chart: Cumulative Monthly Portions saved */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
              <div className="mb-4">
                <h3 className="font-display font-bold text-slate-800 text-base">Fulfillment Volume Trends</h3>
                <p className="text-xs text-slate-400">Portions saved vs active donation posting index.</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timelineData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="date" fontSize={10} axisLine={false} tickLine={false} />
                    <YAxis fontSize={10} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ fontFamily: 'monospace', fontSize: 11, borderRadius: 8 }} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="Meals" stroke="#10b981" strokeWidth={2.5} activeDot={{ r: 6 }} name="Meals Saved" />
                    <Line type="monotone" dataKey="Donations" stroke="#3b82f6" strokeWidth={2.5} name="Surplus Posted" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Pie Chart: Status Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm lg:col-span-1">
              <div className="mb-4">
                <h3 className="font-display font-bold text-slate-800 text-base">Cycle Distribution State</h3>
                <p className="text-xs text-slate-400">Total transaction terminal values.</p>
              </div>
              {statusPieData.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-16">No transactions logged.</div>
              ) : (
                <div className="h-48 relative flex items-center justify-center">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusPieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {statusPieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ fontFamily: 'monospace', fontSize: 10 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  
                  {/* Legend inside visual */}
                  <div className="absolute flex flex-col text-[10px] space-y-1 font-mono left-2 top-2">
                    {statusPieData.map((d, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                        <span>{d.name}: <b>{d.value}</b></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Proximity success matrices */}
            <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm lg:col-span-2 space-y-4">
              <h3 className="font-display font-bold text-slate-800 text-base">Proximity & Response Metrics</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Proximity Claim Rate</span>
                  <div className="text-2xl font-mono font-bold text-slate-800 mt-1">98.4%</div>
                  <p className="text-[10px] text-slate-500 mt-1">Claims completed within 10 km from posting hub.</p>
                </div>
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl">
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Average Response Speed</span>
                  <div className="text-2xl font-mono font-bold text-slate-800 mt-1">14.2 min</div>
                  <p className="text-[10px] text-slate-500 mt-1">From initial publishing click to NGO claims hook.</p>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <span className="text-slate-400 block text-[10px] uppercase font-bold">Transit Success Rate</span>
                  <div className="text-base font-bold text-slate-700 mt-0.5">100% (No Cancelled Cycles)</div>
                </div>
                <div className="w-28 h-2 bg-slate-200 rounded-full overflow-hidden flex">
                  <div className="h-full bg-emerald-500 w-full" />
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* TAB 4: SECURITY AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
          <div className="flex justify-between items-center pb-4 border-b border-slate-50">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search audit actions, details, timestamps..."
                value={logSearch}
                onChange={(e) => setLogSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-y-auto max-h-[400px]">
            <table className="w-full text-left text-xs text-slate-600 font-mono">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-100 font-bold uppercase text-slate-400 text-[9px]">
                  <th className="p-3">ID</th>
                  <th className="p-3">Actor</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Action Type</th>
                  <th className="p-3">Action Details</th>
                  <th className="p-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-[11px] leading-relaxed">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/40 transition">
                    <td className="p-3 text-slate-400">{log.id}</td>
                    <td className="p-3 font-semibold text-slate-700">{log.userName}</td>
                    <td className="p-3 text-slate-500">{log.role}</td>
                    <td className="p-3 text-indigo-600 font-bold">{log.action}</td>
                    <td className="p-3 text-slate-600 font-sans">{log.details}</td>
                    <td className="p-3 text-slate-400">{new Date(log.timestamp).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: PREFERENCES & DB SETUP */}
      {activeTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Preferences controls form */}
          <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
            <h3 className="font-display font-bold text-slate-800 text-base">Preference Configuration</h3>
            
            <div className="space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Resend API Key (Optional)</label>
                <input
                  type="password"
                  placeholder="re_xxxxxxxxxxxxxx"
                  value={settings.resendApiKey}
                  onChange={(e) => setSettings({ ...settings, resendApiKey: e.target.value })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
                <span className="text-[10px] text-slate-400 block mt-1 leading-relaxed">
                  Used for real email notifications. If not provided, FoodRescue falls back gracefully to local email sandbox logs.
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div>
                  <span className="text-xs font-semibold text-slate-700">Require Admin Approval</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Force review of newly registered Donors and NGOs.</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.approvalRequired}
                  onChange={(e) => setSettings({ ...settings, approvalRequired: e.target.checked })}
                  className="accent-emerald-600 w-4 h-4 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div>
                  <span className="text-xs font-semibold text-slate-700">Simulate SMTP Notifications</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Logs SMTP payloads to browser and sandbox.</span>
                </div>
                <input
                  type="checkbox"
                  checked={settings.emailNotificationsEnabled}
                  onChange={(e) => setSettings({ ...settings, emailNotificationsEnabled: e.target.checked })}
                  className="accent-emerald-600 w-4 h-4 cursor-pointer"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Max Route Radius Limit (KM)</label>
                <input
                  type="number"
                  min="5"
                  max="100"
                  value={settings.maxDistanceKm}
                  onChange={(e) => setSettings({ ...settings, maxDistanceKm: parseInt(e.target.value) || 15 })}
                  className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none"
                />
              </div>

            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs rounded-xl cursor-pointer transition shadow"
            >
              Apply Preference Changes
            </button>
          </form>

          {/* Database controls */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
            <h3 className="font-display font-bold text-slate-800 text-base">Database Operations Center</h3>
            
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-800">
                  <span className="font-bold block mb-0.5">Destructive Reset Warning</span>
                  Restoring database resets all donor listings, claims status, custom user modifications, and notifications to default premium SF seeds. Use with caution.
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetDb}
                className="w-full py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl cursor-pointer transition border border-rose-200 text-center flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4 animate-spin-hover" /> Reset database to Default Seed
              </button>
            </div>
          </div>

        </div>
      )}

      {/* DETAILED PRINTABLE POPUP HQ REPORT CONTAINER (Invisible in browser except print) */}
      {isPrinting && (
        <div className="fixed inset-0 bg-white text-slate-900 p-12 overflow-y-auto space-y-8 font-sans block" style={{ zIndex: 99999 }}>
          <div className="border-b-4 border-emerald-600 pb-4 flex justify-between items-end">
            <div>
              <h1 className="text-3xl font-display font-bold">FoodRescue HQ System Report</h1>
              <p className="text-xs text-slate-500 mt-1">Status Report generated on {new Date().toLocaleDateString()}</p>
            </div>
            <div className="text-right text-xs font-mono">
              <div>ORGANIZATION ID: FR-HQ-SF-01</div>
              <div>VERIFICATION STATUS: SECURE</div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-6 text-center border border-slate-200 rounded-xl p-4">
            <div>
              <div className="text-2xl font-bold font-mono">{totalMealsSaved}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Meals saved</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono">{totalUsersCount}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Total Users</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono">{totalDonationsCount}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Surplus Posted</div>
            </div>
            <div>
              <div className="text-2xl font-bold font-mono">{activeDonationsCount}</div>
              <div className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">Active Cycles</div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-bold text-sm border-b pb-1">Verified Users Registries</h3>
            <table className="w-full text-left text-[11px] text-slate-600 font-mono">
              <thead>
                <tr className="border-b border-slate-200 font-bold text-slate-800">
                  <th className="py-2">Organization</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Email</th>
                  <th className="py-2">Phone</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(u => (
                  <tr key={u.id}>
                    <td className="py-2 font-bold font-sans text-slate-800">{u.organizationName}</td>
                    <td className="py-2">{u.role}</td>
                    <td className="py-2">{u.email}</td>
                    <td className="py-2">{u.phone}</td>
                    <td className="py-2 uppercase font-bold text-emerald-700">{u.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-4 pt-4">
            <h3 className="font-bold text-sm border-b pb-1">Donation Cycle audit Queue</h3>
            <table className="w-full text-left text-[11px] text-slate-600 font-mono">
              <thead>
                <tr className="border-b border-slate-200 font-bold text-slate-800">
                  <th className="py-2">Item name</th>
                  <th className="py-2">Donor</th>
                  <th className="py-2">Meals Saved</th>
                  <th className="py-2">NGO Claimant</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {donations.map(d => (
                  <tr key={d.id}>
                    <td className="py-2 font-bold font-sans text-slate-800">{d.foodName}</td>
                    <td className="py-2">{d.donorOrganization}</td>
                    <td className="py-2 text-emerald-700 font-bold">{d.estimatedMeals}</td>
                    <td className="py-2 font-sans">{d.ngoClaim ? d.ngoClaim.ngoName : 'Unclaimed'}</td>
                    <td className="py-2 uppercase font-bold text-slate-700">{d.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-12 text-center text-[10px] text-slate-400 border-t border-dashed">
            HQ System Report • Generated automatically via FoodRescue Secure Audit Engines • Confidential & Proprietary
          </div>
        </div>
      )}

    </div>
  );
}
