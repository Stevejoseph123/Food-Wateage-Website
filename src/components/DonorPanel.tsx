import { useState, useEffect, FormEvent, DragEvent } from 'react';
import { mockDb } from '../data/mockDb';
import { User, Donation, DonationStatus } from '../types';
import { Plus, Search, Filter, SlidersHorizontal, Calendar, Clock, MapPin, Phone, User as UserIcon, Heart, FileText, Sparkles, Image as ImageIcon, CheckCircle, Flame, Map } from 'lucide-react';
import KPICard from './KPICard';
import LeafletMap from './LeafletMap';
import { triggerEmailSimulation } from './NotificationPanel';

interface DonorPanelProps {
  user: User;
}

// Preset food images based on category to make visual listings pristine
const CATEGORY_PRESETS = {
  'Cooked Meal': [
    { name: 'Warm Biryani / Rice', url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400' },
    { name: 'Fresh Vegetable Curry', url: 'https://images.unsplash.com/photo-1540340510720-897abb73f2ec?w=400' },
    { name: 'Assorted Pasta & Slices', url: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400' }
  ],
  'Bakery': [
    { name: 'Sourdough & Artisanal', url: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400' },
    { name: 'Sweet Muffins & Pastries', url: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400' }
  ],
  'Dry Groceries': [
    { name: 'Canned Soups & Legumes', url: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?w=400' },
    { name: 'Pasta, Oats & Rice Grains', url: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=400' }
  ],
  'Fresh Produce': [
    { name: 'Mixed Vegetables Bag', url: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=400' },
    { name: 'Fresh Apples & Berries', url: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?w=400' }
  ],
  'Dairy': [
    { name: 'Milk Cartons & Yogurts', url: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400' },
    { name: 'Assorted Cheese & Creams', url: 'https://images.unsplash.com/photo-1486299267070-83823f5448dd?w=400' }
  ],
  'Other': [
    { name: 'Miscellaneous Package', url: 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400' }
  ]
};

export default function DonorPanel({ user }: DonorPanelProps) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  
  // Create donation form state
  const [foodName, setFoodName] = useState('');
  const [category, setCategory] = useState<Donation['category']>('Cooked Meal');
  const [quantity, setQuantity] = useState(10);
  const [quantityUnit, setQuantityUnit] = useState('servings');
  const [estimatedMeals, setEstimatedMeals] = useState(10);
  const [description, setDescription] = useState('');
  const [prepDate, setPrepDate] = useState(new Date().toISOString().slice(0, 16));
  const [expiryHours, setExpiryHours] = useState(4); // Expiry delta in hours
  const [pickupAddress, setPickupAddress] = useState(user.address);
  const [lat, setLat] = useState(user.latitude ?? 37.7749);
  const [lng, setLng] = useState(user.longitude ?? -122.4194);
  const [contactName, setContactName] = useState(user.name);
  const [contactPhone, setContactPhone] = useState(user.phone);
  
  // Custom picture picker
  const [customPhotoUrl, setCustomPhotoUrl] = useState('');
  const [selectedPresetUrl, setSelectedPresetUrl] = useState('');

  // Search, Filter and Sorting state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'newest' | 'meals'>('newest');

  // Load donor specific donations
  const fetchDonations = () => {
    const all = mockDb.getDonations();
    setDonations(all.filter(d => d.donorId === user.id));
  };

  useEffect(() => {
    fetchDonations();
    const interval = setInterval(fetchDonations, 2000);
    return () => clearInterval(interval);
  }, [user.id]);

  // Handle Preset selection or auto select first preset when category changes
  useEffect(() => {
    const presets = CATEGORY_PRESETS[category];
    if (presets && presets.length > 0) {
      setSelectedPresetUrl(presets[0].url);
    }
  }, [category]);

  const handleCreateDonation = (e: FormEvent) => {
    e.preventDefault();
    
    const expiryTime = new Date(Date.now() + expiryHours * 60 * 60 * 1000).toISOString();

    const newDonation: Donation = {
      id: `don_${Date.now()}`,
      donorId: user.id,
      donorName: user.name,
      donorOrganization: user.organizationName,
      foodName,
      category,
      quantity,
      quantityUnit,
      estimatedMeals,
      description,
      prepDate: new Date(prepDate).toISOString(),
      expiryTime,
      pickupAddress,
      contactName,
      contactPhone,
      photoUrl: customPhotoUrl || selectedPresetUrl || 'https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=400',
      status: 'Available',
      latitude: lat,
      longitude: lng,
      createdAt: new Date().toISOString()
    };

    const allDonations = mockDb.getDonations();
    mockDb.saveDonations([newDonation, ...allDonations]);

    // Audit Log
    mockDb.addAuditLog(user.id, user.name, 'Donor', 'DONATION_CREATE', `Created donation ${newDonation.foodName} (${newDonation.quantity} ${newDonation.quantityUnit})`);

    // In-App trigger and Email Simulation to Admins and nearby NGOs
    mockDb.getUsers().forEach(recipient => {
      if (recipient.role === 'Admin') {
        mockDb.addNotification(
          recipient.id,
          'Donation Created',
          `Donor ${user.organizationName} created a new donation of ${newDonation.foodName}.`,
          'info'
        );
      } else if (recipient.role === 'NGO' && recipient.status === 'approved') {
        // Only trigger simulated email to approved NGOs
        mockDb.addNotification(
          recipient.id,
          'New Available Food!',
          `${user.organizationName} has posted ${newDonation.quantity} ${newDonation.quantityUnit} of ${newDonation.foodName}. Expiry inside ${expiryHours} hours.`,
          'success'
        );
        
        triggerEmailSimulation(
          recipient.email,
          'Urgent surplus food alert near you!',
          `Hello ${recipient.name} at ${recipient.organizationName},\n\nA nearby approved donor, ${user.organizationName}, has just posted a surplus donation of "${newDonation.foodName}" estimated to save ${newDonation.estimatedMeals} meals.\n\nEstimated Expiry: ${new Date(newDonation.expiryTime).toLocaleTimeString()}\nPickup Address: ${newDonation.pickupAddress}\n\nLog in now to claim it before it expires!\n\nBest regards,\nThe FoodRescue Team`
        );
      }
    });

    // Reset Form and Modal
    setFoodName('');
    setDescription('');
    setQuantity(10);
    setEstimatedMeals(10);
    setCustomPhotoUrl('');
    setShowCreateModal(false);
    fetchDonations();
  };

  const handleCancelDonation = (id: string) => {
    const all = mockDb.getDonations();
    const target = all.find(d => d.id === id);
    if (!target) return;

    const updated = all.map(d => {
      if (d.id === id) {
        return { ...d, status: 'Cancelled' as DonationStatus };
      }
      return d;
    });
    mockDb.saveDonations(updated);

    // Logs & notifications
    mockDb.addAuditLog(user.id, user.name, 'Donor', 'DONATION_CANCEL', `Cancelled donation ${target.foodName}`);
    
    // Notify NGO if they claimed it
    if (target.ngoClaim) {
      mockDb.addNotification(
        target.ngoClaim.ngoId,
        'Donation Cancelled by Donor',
        `Unfortunately, ${user.organizationName} has cancelled the donation: ${target.foodName}.`,
        'error'
      );
    }
    fetchDonations();
  };

  // Drag and drop photo mock
  const handlePhotoDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    // Simulate real file reading and converting to mock base64/url
    setCustomPhotoUrl('https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400');
  };

  // KPI Calculations
  const totalDonationsCount = donations.length;
  const activeDonationsCount = donations.filter(d => d.status === 'Available' || d.status === 'Claimed').length;
  const completedDonationsCount = donations.filter(d => d.status === 'Delivered').length;
  const totalMealsSaved = donations
    .filter(d => d.status === 'Delivered' || d.status === 'Collected')
    .reduce((acc, curr) => acc + curr.estimatedMeals, 0);

  // Search & Filtering Logics
  const filteredDonations = donations
    .filter(d => {
      const matchSearch = d.foodName.toLowerCase().includes(search.toLowerCase()) || 
                          d.description.toLowerCase().includes(search.toLowerCase());
      const matchStatus = statusFilter === 'All' || d.status === statusFilter;
      const matchCategory = categoryFilter === 'All' || d.category === categoryFilter;
      return matchSearch && matchStatus && matchCategory;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      } else {
        return b.estimatedMeals - a.estimatedMeals;
      }
    });

  return (
    <div className="space-y-8 p-1">
      
      {/* Top Welcome Title Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Verified Food Donor
          </span>
          <h1 className="text-3xl font-display font-bold text-slate-800 mt-2 tracking-tight">
            Dashboard — {user.organizationName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Publish fresh surplus food, track current claims, and audit cumulative community impact.
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer shadow-md shadow-emerald-600/10 hover:scale-[1.02]"
        >
          <Plus className="w-4 h-4" /> Create Donation
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <KPICard 
          title="Total Posted" 
          value={totalDonationsCount} 
          icon={<Heart className="w-5 h-5" />} 
          description="Cumulative published records"
        />
        <KPICard 
          title="Meals Saved" 
          value={totalMealsSaved} 
          icon={<Sparkles className="w-5 h-5" />} 
          description="Delivered & collected portions"
          colorClass="border-emerald-100 bg-emerald-50/20"
        />
        <KPICard 
          title="Active Claims" 
          value={activeDonationsCount} 
          icon={<Clock className="w-5 h-5" />} 
          description="Awaiting pickup or collection"
        />
        <KPICard 
          title="Deliveries Completed" 
          value={completedDonationsCount} 
          icon={<CheckCircle className="w-5 h-5" />} 
          description="Succesfully completed cycles"
        />
      </div>

      {/* Main History and Filters Panel */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        
        {/* Search & Filter Header */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-50">
          <div className="flex items-center gap-2 w-full lg:w-96">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search food by name, keywords..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
            {/* Status Filter */}
            <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200 overflow-x-auto whitespace-nowrap max-w-full [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {['All', 'Available', 'Claimed', 'Delivered', 'Expired'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition shrink-0 ${
                    statusFilter === status 
                      ? 'bg-white text-slate-800 shadow-sm' 
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
            >
              <option value="All">All Categories</option>
              <option value="Cooked Meal">Cooked Meals</option>
              <option value="Bakery">Bakery</option>
              <option value="Dry Groceries">Dry Groceries</option>
              <option value="Fresh Produce">Fresh Produce</option>
              <option value="Dairy">Dairy</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="py-1.5 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="meals">Sort: Meals Count</option>
            </select>
          </div>
        </div>

        {/* History List */}
        {filteredDonations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Heart className="w-12 h-12 text-slate-200 mb-3" />
            <p className="text-sm font-semibold text-slate-600">No matching donations found</p>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">Create your first surplus food donation using the button at the top right.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDonations.map((donation) => {
              const isExpired = donation.status === 'Expired';
              const isClaimed = donation.status === 'Claimed';
              const isCollected = donation.status === 'Collected';
              const isDelivered = donation.status === 'Delivered';

              return (
                <div key={donation.id} className="border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm hover:shadow-md transition duration-200 flex flex-col justify-between">
                  {/* Visual Image Banner */}
                  <div className="relative h-44 bg-slate-100">
                    <img 
                      src={donation.photoUrl} 
                      alt={donation.foodName}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    
                    {/* Floating Status Badge */}
                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest rounded-full shadow-sm text-white ${
                        donation.status === 'Available' ? 'bg-emerald-500' :
                        donation.status === 'Claimed' ? 'bg-blue-500' :
                        donation.status === 'Collected' ? 'bg-amber-500' :
                        donation.status === 'Delivered' ? 'bg-purple-600' :
                        donation.status === 'Expired' ? 'bg-rose-500' : 'bg-slate-400'
                      }`}>
                        {donation.status}
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-3 bg-black/50 backdrop-blur-md text-white text-[10px] font-bold font-mono px-2 py-0.5 rounded">
                      {donation.category}
                    </div>
                  </div>

                  {/* Core Card Details */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-display font-bold text-slate-800 text-base line-clamp-1">{donation.foodName}</h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed h-8">{donation.description || 'No description provided.'}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 py-2 border-y border-slate-50 text-xs font-medium">
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Quantity</span>
                        <span className="text-slate-700">{donation.quantity} {donation.quantityUnit}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block text-[10px] uppercase">Est. Meals</span>
                        <span className="text-emerald-600 font-bold font-mono">{donation.estimatedMeals} portions</span>
                      </div>
                    </div>

                    {/* Meta coordinates & Expiry timelines */}
                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span className="line-clamp-1">{donation.pickupAddress}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Clock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                        <span>Expires: <b className={`${isExpired ? 'text-rose-500' : 'text-slate-700'}`}>{new Date(donation.expiryTime).toLocaleString([], { month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</b></span>
                      </div>
                    </div>

                    {/* Progress Timeline Tracker */}
                    <div className="pt-2">
                      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        <span>Available</span>
                        <span>Claimed</span>
                        <span>Collected</span>
                        <span>Delivered</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                        <div className={`h-full ${donation.status === 'Rejected' || donation.status === 'Expired' || donation.status === 'Cancelled' ? 'bg-rose-400 w-full' : 'bg-emerald-500'} transition-all`} style={{
                          width: donation.status === 'Available' ? '25%' :
                                 donation.status === 'Claimed' ? '50%' :
                                 donation.status === 'Collected' ? '75%' :
                                 donation.status === 'Delivered' ? '100%' : '0%'
                        }} />
                      </div>
                    </div>

                    {/* Claim Details info box */}
                    {donation.ngoClaim && (
                      <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1 text-xs">
                        <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                          <span>NGO CLAIM INFO</span>
                          <span className="text-emerald-600">ACTIVE</span>
                        </div>
                        <div className="font-semibold text-slate-700">{donation.ngoClaim.ngoName}</div>
                        {donation.ngoClaim.notes && <p className="text-[11px] text-slate-500 italic">"{donation.ngoClaim.notes}"</p>}
                      </div>
                    )}

                    {/* Actions Row */}
                    <div className="pt-3 border-t border-slate-50 flex items-center gap-2">
                      {(donation.status === 'Available' || donation.status === 'Claimed') ? (
                        <button
                          type="button"
                          onClick={() => handleCancelDonation(donation.id)}
                          className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs rounded-xl cursor-pointer transition text-center"
                        >
                          Cancel Donation
                        </button>
                      ) : (
                        <div className="w-full text-center py-2 text-xs text-slate-400 font-semibold bg-slate-50 rounded-xl">
                          {donation.status === 'Delivered' ? '✓ Donation Fulfilled' : 
                           donation.status === 'Expired' ? '⚠️ Expired & Archieved' : 'Archived State'}
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>

      {/* CREATE DONATION MODAL PANEL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" style={{ zIndex: 1000 }}>
          <div className="bg-white rounded-2xl w-full max-w-3xl shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100">
              <div>
                <h2 className="text-xl font-display font-bold text-slate-800 flex items-center gap-2">
                  <Flame className="w-5 h-5 text-emerald-600 animate-pulse" /> Publish Surplus Food
                </h2>
                <p className="text-xs text-slate-500 mt-1">Specify weight, estimated portions, and exact pickup parameters.</p>
              </div>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={handleCreateDonation} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Left Fields Column */}
                <div className="space-y-4">
                  
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Surplus Food Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Sourdough Bread Loaves, Vegetable Dumplings"
                      value={foodName}
                      onChange={(e) => setFoodName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Food Category</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value as any)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      >
                        <option value="Cooked Meal">Cooked Meal</option>
                        <option value="Bakery">Bakery</option>
                        <option value="Dry Groceries">Dry Groceries</option>
                        <option value="Fresh Produce">Fresh Produce</option>
                        <option value="Dairy">Dairy</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Estimated Meals</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={estimatedMeals}
                        onChange={(e) => {
                          setEstimatedMeals(parseInt(e.target.value) || 0);
                        }}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Quantity</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={quantity}
                        onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Unit</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. kg, portions, boxes"
                        value={quantityUnit}
                        onChange={(e) => setQuantityUnit(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Preparation Date/Time</label>
                      <input
                        type="datetime-local"
                        required
                        value={prepDate}
                        onChange={(e) => setPrepDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition text-slate-600 font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Expiry Period (Hours)</label>
                      <input
                        type="number"
                        required
                        min="1"
                        max="72"
                        value={expiryHours}
                        onChange={(e) => setExpiryHours(parseInt(e.target.value) || 1)}
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Details & Packaged Notes</label>
                    <textarea
                      placeholder="Specify packaging condition, temperature requirements or allergens..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={3}
                      className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    />
                  </div>

                </div>

                {/* Right Interactive Maps & Image Picker Column */}
                <div className="space-y-4">
                  
                  {/* Category High-Fidelity Presets vs Upload Mock */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Select Food Photo / Banner</label>
                    
                    {/* Category Presets Carousel */}
                    <div className="grid grid-cols-3 gap-2 p-2 bg-slate-50 rounded-xl border border-slate-100">
                      {(CATEGORY_PRESETS[category] || []).map((preset, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => { setSelectedPresetUrl(preset.url); setCustomPhotoUrl(''); }}
                          className={`relative h-16 rounded-lg overflow-hidden border transition ${
                            selectedPresetUrl === preset.url && !customPhotoUrl
                              ? 'border-emerald-500 ring-2 ring-emerald-500/20' 
                              : 'border-transparent'
                          }`}
                        >
                          <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          <span className="absolute bottom-0 inset-x-0 bg-black/55 text-[8px] text-white py-0.5 truncate text-center font-bold px-1">{preset.name}</span>
                        </button>
                      ))}
                    </div>

                    {/* Drag and Drop Mock File uploader */}
                    <div 
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={handlePhotoDrop}
                      className="mt-3 p-4 border border-dashed border-slate-200 hover:border-emerald-500 rounded-xl flex flex-col items-center justify-center cursor-pointer bg-slate-50/50 transition-all text-center"
                    >
                      <ImageIcon className="w-6 h-6 text-slate-400 mb-1" />
                      <span className="text-[11px] font-semibold text-slate-600">Drag & Drop or Click to Upload</span>
                      <span className="text-[9px] text-slate-400 mt-0.5">Supports high-res PNG, JPG (base64 storage)</span>
                    </div>
                  </div>

                  {/* Pickup Coordinates Pinning Map */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="block text-xs font-semibold text-slate-500 uppercase">Interactive Pickup Coordinates</label>
                      <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                        lat: {lat.toFixed(4)}, lng: {lng.toFixed(4)}
                      </span>
                    </div>
                    <div className="h-44 rounded-xl overflow-hidden border border-slate-200">
                      <LeafletMap 
                        mode="picker"
                        center={{ lat: user.latitude ?? 37.7749, lng: user.longitude ?? -122.4194 }}
                        selectedLocation={{ lat, lng }}
                        onLocationSelect={(lt, ln) => {
                          setLat(lt);
                          setLng(ln);
                        }}
                      />
                    </div>
                  </div>

                </div>

              </div>

              {/* Form Bottom Contact Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">On-Site Contact Name</label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">On-Site Contact Phone</label>
                  <input
                    type="text"
                    required
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-4 justify-end">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-5 py-2.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl cursor-pointer transition"
                >
                  Publish Now
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
