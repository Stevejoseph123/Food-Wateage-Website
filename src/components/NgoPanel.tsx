import { useState, useEffect, FormEvent } from 'react';
import { mockDb } from '../data/mockDb';
import { User, Donation, DonationStatus, NGOClaim } from '../types';
import { Search, MapPin, Clock, ShieldCheck, Heart, Navigation, ThumbsUp, Map, Eye, Calendar, Sparkles, Filter, Phone } from 'lucide-react';
import KPICard from './KPICard';
import LeafletMap from './LeafletMap';
import { triggerEmailSimulation } from './NotificationPanel';

interface NgoPanelProps {
  user: User;
}

export default function NgoPanel({ user }: NgoPanelProps) {
  const [allDonations, setAllDonations] = useState<Donation[]>([]);
  const [activeTab, setActiveTab] = useState<'discover' | 'nearby' | 'active' | 'history'>('discover');
  const [selectedNearbyDonation, setSelectedNearbyDonation] = useState<Donation | null>(null);
  
  // Searching & filtering available donations
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [distanceLimit, setDistanceLimit] = useState(15); // Default radius filter in KM

  // Notes state for complete collection
  const [claimNotes, setClaimNotes] = useState('');
  const [selectedDonationForAction, setSelectedDonationForAction] = useState<Donation | null>(null);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [modalActionType, setModalActionType] = useState<'claim' | 'collect' | 'deliver'>('claim');

  const fetchDonations = () => {
    setAllDonations(mockDb.getDonations());
  };

  useEffect(() => {
    fetchDonations();
    const interval = setInterval(fetchDonations, 2000);
    return () => clearInterval(interval);
  }, []);

  // NGO position
  const ngoLat = user.latitude ?? 13.0332;
  const ngoLng = user.longitude ?? 80.2754;

  // Haversine formula helper
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371; // km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // 1. Discover list: Awaiting claims (Available status, within distance)
  const availableDonations = allDonations
    .filter(d => {
      if (d.status !== 'Available') return false;
      const distance = getDistance(ngoLat, ngoLng, d.latitude, d.longitude);
      const matchDistance = distance <= distanceLimit;
      const matchSearch = d.foodName.toLowerCase().includes(search.toLowerCase()) || 
                          d.donorOrganization.toLowerCase().includes(search.toLowerCase());
      const matchCategory = categoryFilter === 'All' || d.category === categoryFilter;
      return matchDistance && matchSearch && matchCategory;
    })
    .sort((a, b) => {
      // Sort by proximity
      const distA = getDistance(ngoLat, ngoLng, a.latitude, a.longitude);
      const distB = getDistance(ngoLat, ngoLng, b.latitude, b.longitude);
      return distA - distB;
    });

  // 2. Active Claims: Claimed or Collected by THIS NGO
  const activeClaims = allDonations.filter(d => 
    d.ngoClaim && 
    d.ngoClaim.ngoId === user.id && 
    (d.status === 'Claimed' || d.status === 'Collected')
  );

  // 3. Delivered History: Fulfilled by THIS NGO
  const completedClaims = allDonations.filter(d => 
    d.ngoClaim && 
    d.ngoClaim.ngoId === user.id && 
    d.status === 'Delivered'
  );

  // Claim/Collection Action Trigger
  const handleActionClick = (donation: Donation, action: 'claim' | 'collect' | 'deliver') => {
    setSelectedDonationForAction(donation);
    setModalActionType(action);
    setClaimNotes('');
    setShowNotesModal(true);
  };

  const submitClaimAction = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDonationForAction) return;

    const id = selectedDonationForAction.id;
    const all = mockDb.getDonations();

    const updated = all.map(d => {
      if (d.id === id) {
        let updatedStatus: DonationStatus = d.status;
        let claimObj: NGOClaim | undefined = d.ngoClaim;

        if (modalActionType === 'claim') {
          updatedStatus = 'Claimed';
          claimObj = {
            id: `clm_${Date.now()}`,
            donationId: d.id,
            ngoId: user.id,
            ngoName: user.organizationName,
            claimedAt: new Date().toISOString(),
            status: 'Claimed',
            notes: claimNotes
          };
          
          // Log & Notification to Donor and Admins
          mockDb.addAuditLog(user.id, user.name, 'NGO', 'DONATION_CLAIM', `Claimed food donation "${d.foodName}"`);
          
          mockDb.addNotification(
            d.donorId,
            'Surplus Food Claimed!',
            `${user.organizationName} has claimed your donation of ${d.foodName}. They left a note: "${claimNotes || 'A volunteer will pick this up soon!'}"`,
            'success'
          );

          // Simulate Email back to Donor
          const donorUser = mockDb.getUsers().find(u => u.id === d.donorId);
          if (donorUser) {
            triggerEmailSimulation(
              donorUser.email,
              `Your donation "${d.foodName}" has been Claimed!`,
              `Hello ${donorUser.name},\n\nGreat news! A verified NGO, ${user.organizationName}, has claimed your surplus food donation: "${d.foodName}".\n\nNotes from NGO: "${claimNotes || 'No notes provided.'}"\nNGO Phone: ${user.phone}\n\nPlease keep the food properly packaged and ready for collection.\n\nThank you for saving food!\nThe FoodRescue Team`
            );
          }

        } else if (modalActionType === 'collect') {
          updatedStatus = 'Collected';
          if (claimObj) {
            claimObj.collectedAt = new Date().toISOString();
            claimObj.status = 'Collected';
          }
          mockDb.addAuditLog(user.id, user.name, 'NGO', 'DONATION_COLLECT', `Collected food donation "${d.foodName}"`);
          mockDb.addNotification(
            d.donorId,
            'Donation Collected',
            `${user.organizationName} confirmed successful pickup of ${d.foodName}.`,
            'info'
          );
        } else if (modalActionType === 'deliver') {
          updatedStatus = 'Delivered';
          if (claimObj) {
            claimObj.deliveredAt = new Date().toISOString();
            claimObj.status = 'Delivered';
          }
          mockDb.addAuditLog(user.id, user.name, 'NGO', 'DONATION_DELIVER', `Delivered food donation "${d.foodName}" to recipients`);
          mockDb.addNotification(
            d.donorId,
            'Donation Delivered!',
            `Success! ${user.organizationName} completed delivery of ${d.foodName}. Recipient response: "${claimNotes || 'Food was warmly welcomed!'}"`,
            'success'
          );
        }

        return { ...d, status: updatedStatus, ngoClaim: claimObj };
      }
      return d;
    });

    mockDb.saveDonations(updated);
    setShowNotesModal(false);
    setSelectedDonationForAction(null);
    fetchDonations();
  };

  const cancelClaim = (donationId: string) => {
    const all = mockDb.getDonations();
    const target = all.find(d => d.id === donationId);
    if (!target) return;

    const updated = all.map(d => {
      if (d.id === donationId) {
        return {
          ...d,
          status: 'Available' as DonationStatus,
          ngoClaim: undefined
        };
      }
      return d;
    });

    mockDb.saveDonations(updated);
    mockDb.addAuditLog(user.id, user.name, 'NGO', 'CLAIM_CANCEL', `Cancelled claim on donation "${target.foodName}"`);
    mockDb.addNotification(
      target.donorId,
      'Claim Cancelled by NGO',
      `The NGO ${user.organizationName} had to release their claim on your donation: "${target.foodName}". It is now available for other NGOs.`,
      'warning'
    );
    fetchDonations();
  };

  // KPI calculations
  const totalClaimedCount = completedClaims.length + activeClaims.length;
  const activeClaimsCount = activeClaims.length;
  const totalMealsDistributed = completedClaims.reduce((acc, curr) => acc + curr.estimatedMeals, 0);

  return (
    <div className="space-y-8 p-1">
      
      {/* NGO Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Verified NGO Recipient
          </span>
          <h1 className="text-3xl font-display font-bold text-slate-800 mt-2 tracking-tight">
            Dashboard — {user.organizationName}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Browse available regional donations, claim food, and document deliveries.
          </p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <KPICard 
          title="Meals Distributed" 
          value={totalMealsDistributed} 
          icon={<ThumbsUp className="w-5 h-5" />} 
          description="Delivered portion metrics"
          colorClass="border-emerald-100 bg-emerald-50/20"
        />
        <KPICard 
          title="Active Pickups" 
          value={activeClaimsCount} 
          icon={<Clock className="w-5 h-5" />} 
          description="Claimed/collected awaiting drop-off"
        />
        <KPICard 
          title="Total Claims Handled" 
          value={totalClaimedCount} 
          icon={<ShieldCheck className="w-5 h-5" />} 
          description="All claims including active"
        />
      </div>

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl max-w-2xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('discover')}
          className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'discover' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Discover List ({availableDonations.length})
        </button>
        <button
          onClick={() => setActiveTab('nearby')}
          className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'nearby' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Nearby Map ({availableDonations.length})
        </button>
        <button
          onClick={() => setActiveTab('active')}
          className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'active' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          My Active Pickups ({activeClaims.length})
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex-1 py-2 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition ${
            activeTab === 'history' ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          Distribution Log ({completedClaims.length})
        </button>
      </div>

      {/* TAB 1: DISCOVER/MAP GRID */}
      {activeTab === 'discover' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Filter Controls and List */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Search/Filter Controls */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search by food name or donor organization..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                  />
                </div>
                
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none"
                >
                  <option value="All">All Categories</option>
                  <option value="Cooked Meal">Cooked Meals</option>
                  <option value="Bakery">Bakery</option>
                  <option value="Dry Groceries">Dry Groceries</option>
                  <option value="Fresh Produce">Fresh Produce</option>
                  <option value="Dairy">Dairy</option>
                </select>
              </div>

              {/* Slider for Distance Proximity Radius */}
              <div className="flex items-center justify-between gap-4 pt-2">
                <div className="flex items-center gap-2">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs font-semibold text-slate-600">Search Radius Limit:</span>
                </div>
                <div className="flex items-center gap-3 flex-1 max-w-xs justify-end">
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={distanceLimit}
                    onChange={(e) => setDistanceLimit(parseInt(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer h-1 bg-slate-200 rounded"
                  />
                  <span className="text-xs font-mono font-bold text-slate-800 shrink-0">{distanceLimit} km</span>
                </div>
              </div>

            </div>

            {/* List */}
            {availableDonations.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center shadow-sm">
                <MapPin className="w-12 h-12 text-slate-200 mx-auto mb-3 animate-bounce" />
                <p className="text-sm font-semibold text-slate-600">No surplus food nearby</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">Try extending your search radius limit or clearing search parameters.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {availableDonations.map((donation) => {
                  const dist = getDistance(ngoLat, ngoLng, donation.latitude, donation.longitude);
                  
                  return (
                    <div key={donation.id} className="bg-white border border-slate-100 rounded-2xl overflow-hidden p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col md:flex-row gap-5">
                      {/* Photo Thumbnail */}
                      <div className="w-full md:w-44 h-28 rounded-xl overflow-hidden shrink-0 bg-slate-50 relative">
                        <img src={donation.photoUrl} alt={donation.foodName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-xs text-[8px] text-white uppercase font-bold px-1.5 py-0.5 rounded">
                          {donation.category}
                        </div>
                      </div>

                      {/* Info Details */}
                      <div className="flex-1 flex flex-col justify-between space-y-3">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display font-bold text-slate-800 text-base">{donation.foodName}</h3>
                            <span className="text-[10px] font-bold font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
                              {dist.toFixed(1)} km away
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 font-semibold">Donor: {donation.donorOrganization}</p>
                          <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{donation.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-y-2 justify-between pt-2 border-t border-slate-50 text-xs">
                          <div className="flex gap-4">
                            <span className="text-slate-600">Qty: <b>{donation.quantity} {donation.quantityUnit}</b></span>
                            <span className="text-slate-600">Est. Meals: <b className="text-emerald-600">{donation.estimatedMeals}</b></span>
                          </div>
                          <div className="flex items-center gap-1 text-amber-600 font-semibold text-[11px]">
                            <Clock className="w-3.5 h-3.5" />
                            <span>Expires: {new Date(donation.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        </div>

                        {/* Claim Button */}
                        <div className="pt-2 flex justify-end">
                          <button
                            onClick={() => handleActionClick(donation, 'claim')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-1.5 rounded-xl transition cursor-pointer"
                          >
                            Claim Food Rescue
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

          </div>

          {/* Right Column: Dynamic Leaflet Proximity Map */}
          <div className="lg:col-span-5 h-[300px] sm:h-[400px] lg:h-auto sticky top-24">
            <div className="h-full bg-white rounded-2xl border border-slate-100 p-4 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2">
                  <Map className="w-4 h-4 text-emerald-600" /> Interactive Proximity Map
                </span>
                <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded font-bold">
                  NGO Hub Center
                </span>
              </div>
              <div className="flex-1 rounded-xl overflow-hidden border border-slate-200">
                <LeafletMap 
                  mode="multi-browse"
                  center={{ lat: ngoLat, lng: ngoLng }}
                  ngoLocation={{ lat: ngoLat, lng: ngoLng }}
                  donations={allDonations}
                  onClaimDonation={(id) => {
                    const selected = allDonations.find(d => d.id === id);
                    if (selected) handleActionClick(selected, 'claim');
                  }}
                />
              </div>
            </div>
          </div>

        </div>
      )}

      {/* TAB 1.5: NEARBY RADAR MAP (DEDICATED FULL EXPERIENCE) */}
      {activeTab === 'nearby' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Category Filter Pills UI */}
          <div className="lg:col-span-12 bg-white rounded-2xl border border-slate-100 p-4 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-emerald-600" />
              <span className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">Filter Map Markers by Category:</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { name: 'All', icon: Sparkles },
                { name: 'Cooked Meal', icon: Heart },
                { name: 'Bakery', icon: Sparkles },
                { name: 'Dry Groceries', icon: ShieldCheck },
                { name: 'Fresh Produce', icon: Navigation },
                { name: 'Dairy', icon: Eye },
                { name: 'Other', icon: Filter },
              ].map((cat) => {
                const isSelected = categoryFilter === cat.name;
                const CatIcon = cat.icon;
                return (
                  <button
                    key={cat.name}
                    onClick={() => setCategoryFilter(cat.name)}
                    className={`px-3 py-1.5 text-xs font-bold rounded-xl border transition cursor-pointer flex items-center gap-1.5 ${
                      isSelected 
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow shadow-emerald-600/10' 
                        : 'bg-white text-slate-600 border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <CatIcon className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : 'text-slate-400'}`} />
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
          
          {/* Left Side: Proximity Radar Listings */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-slate-800 text-sm flex items-center gap-2">
                    <Navigation className="w-4 h-4 text-emerald-600 animate-pulse" />
                    <span>Live Proximity Radar</span>
                  </h3>
                  <p className="text-[10px] text-slate-400">Calculated dynamically relative to your NGO hub</p>
                </div>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded font-mono">
                  {availableDonations.length} within {distanceLimit} km
                </span>
              </div>

              {/* Radius filter slider */}
              <div className="space-y-2 pt-2 border-t border-slate-50">
                <div className="flex justify-between text-xs font-semibold text-slate-500">
                  <span>Search Proximity Radius:</span>
                  <span className="text-emerald-600 font-bold font-mono">{distanceLimit} km</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="50"
                  step="1"
                  value={distanceLimit}
                  onChange={(e) => setDistanceLimit(Number(e.target.value))}
                  className="w-full h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                />
              </div>
            </div>

            {/* List of nearby cards with flyTo map handlers */}
            <div className="space-y-4 max-h-[440px] overflow-y-auto pr-2 custom-scrollbar">
              {availableDonations.length === 0 ? (
                <div className="py-12 bg-white rounded-2xl border border-slate-100 text-center text-xs text-slate-500 p-6 shadow-sm">
                  <Map className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                  <p className="font-semibold">No available donations nearby</p>
                  <p className="text-[10px] text-slate-400 mt-1">Try expanding your search proximity radius above or clear your filters.</p>
                </div>
              ) : (
                availableDonations.map((donation) => {
                  const distance = getDistance(ngoLat, ngoLng, donation.latitude, donation.longitude);
                  const isSelected = selectedNearbyDonation?.id === donation.id;

                  return (
                    <div 
                      key={donation.id} 
                      className={`bg-white rounded-2xl p-4 border shadow-xs transition duration-200 flex gap-4 ${
                        isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/15' : 'border-slate-100 hover:border-slate-200'
                      }`}
                    >
                      <div className="w-16 h-16 rounded-xl bg-slate-50 overflow-hidden border border-slate-100 shrink-0 relative">
                        <img 
                          src={donation.photoUrl} 
                          alt={donation.foodName} 
                          className="w-full h-full object-cover" 
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute bottom-1 right-1 bg-slate-900/80 backdrop-blur-xs text-[8px] font-bold px-1 py-0.2 rounded text-white font-mono uppercase">
                          {donation.category}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <h4 className="font-display font-bold text-slate-800 text-xs truncate">{donation.foodName}</h4>
                          <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold font-mono px-1.5 py-0.5 rounded shrink-0">
                            {distance.toFixed(1)} km away
                          </span>
                        </div>

                        <p className="text-[10px] text-slate-500 font-medium truncate">Donor: <b>{donation.donorOrganization}</b></p>

                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-400">
                          <span>Meals: <b className="text-slate-700">{donation.estimatedMeals}</b></span>
                          <span>•</span>
                          <span>Expires: <b className="text-rose-500">{new Date(donation.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</b></span>
                        </div>

                        <div className="flex gap-2 pt-1.5">
                          <button
                            onClick={() => {
                              setSelectedNearbyDonation(donation);
                              if (window.innerWidth < 1024) {
                                setTimeout(() => {
                                  document.getElementById('nearby-map-container')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }, 100);
                              }
                            }}
                            className="flex-1 py-1.5 px-3 border border-slate-200 hover:border-emerald-600 hover:text-emerald-700 text-[10px] font-bold rounded-lg cursor-pointer transition flex items-center justify-center gap-1 bg-slate-50 hover:bg-emerald-50/20"
                          >
                            <MapPin className="w-3 h-3 text-emerald-600" />
                            <span>Locate on Map</span>
                          </button>
                          <button
                            onClick={() => handleActionClick(donation, 'claim')}
                            className="flex-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition shadow shadow-emerald-600/10 flex items-center justify-center gap-1"
                          >
                            <Heart className="w-3 h-3" />
                            <span>Claim Food</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Side: Massive Spatial Interactive Map */}
          <div id="nearby-map-container" className="lg:col-span-7 h-[450px] lg:h-[600px] min-h-[350px] sticky top-24 rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative animate-fade-in">
            <LeafletMap 
              mode="multi-browse"
              center={selectedNearbyDonation ? { lat: selectedNearbyDonation.latitude, lng: selectedNearbyDonation.longitude } : { lat: ngoLat, lng: ngoLng }}
              selectedLocation={selectedNearbyDonation ? { lat: selectedNearbyDonation.latitude, lng: selectedNearbyDonation.longitude } : undefined}
              ngoLocation={{ lat: ngoLat, lng: ngoLng }}
              donations={availableDonations}
              onClaimDonation={(id) => {
                const selected = allDonations.find(d => d.id === id);
                if (selected) handleActionClick(selected, 'claim');
              }}
              onMarkerClick={(donation) => {
                setSelectedNearbyDonation(donation);
              }}
            />

            {/* Slide-in Drawer Over Map container */}
            {selectedNearbyDonation && (
              <div className="absolute right-0 top-0 bottom-0 w-full sm:w-96 bg-white/95 backdrop-blur-md border-l border-slate-200 shadow-2xl z-[1001] flex flex-col transform transition-transform duration-300 ease-out translate-x-0 animate-slide-in">
                {/* Header */}
                <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-emerald-50 text-emerald-700 rounded-lg">
                      <Sparkles className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display font-bold text-slate-800 text-sm">Donation Details</h3>
                      <p className="text-[10px] text-slate-400">Live rescue dispatch dispatch route</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setSelectedNearbyDonation(null)}
                    className="p-1.5 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer transition text-sm font-bold"
                  >
                    ✕
                  </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
                  {/* Photo & Food Name */}
                  <div className="space-y-3">
                    <div className="w-full h-44 rounded-xl bg-slate-50 border border-slate-100 overflow-hidden relative">
                      <img 
                        src={selectedNearbyDonation.photoUrl} 
                        alt={selectedNearbyDonation.foodName} 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute top-3 right-3 bg-emerald-600 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full shadow-sm uppercase tracking-wider">
                        {selectedNearbyDonation.category}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-display font-extrabold text-slate-800 text-sm leading-tight">
                        {selectedNearbyDonation.foodName}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Posted by <b className="text-slate-700">{selectedNearbyDonation.donorOrganization}</b>
                      </p>
                    </div>
                  </div>

                  {/* Real-time Distance Indicator */}
                  {(() => {
                    const distance = getDistance(ngoLat, ngoLng, selectedNearbyDonation.latitude, selectedNearbyDonation.longitude);
                    const estTimeMinutes = Math.round((distance / 25) * 60); // assumes 25 km/h average traffic speed
                    return (
                      <div className="bg-emerald-50/40 rounded-xl p-4 border border-emerald-100/50 space-y-2">
                        <div className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                          <Navigation className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
                          <span>Real-time Volunteer Dispatch Router</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 block font-medium">Hub Distance</span>
                            <span className="text-lg font-extrabold text-slate-800 font-mono">
                              {distance.toFixed(2)} km
                            </span>
                          </div>
                          <div className="space-y-0.5">
                            <span className="text-[10px] text-slate-400 block font-medium">Est. Drive Time</span>
                            <span className="text-lg font-extrabold text-slate-800 font-mono">
                              ~{estTimeMinutes > 0 ? estTimeMinutes : 1} mins
                            </span>
                          </div>
                        </div>
                        <div className="text-[10px] text-emerald-700/80 font-medium">
                          Route coordinates: {selectedNearbyDonation.latitude.toFixed(4)}°N, {selectedNearbyDonation.longitude.toFixed(4)}°E
                        </div>
                      </div>
                    );
                  })()}

                  {/* Quick Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                      <span className="text-[10px] text-slate-400 block font-medium">Est. Servings</span>
                      <span className="text-xs font-bold text-slate-700">~{selectedNearbyDonation.estimatedMeals} meals</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 p-3 rounded-xl">
                      <span className="text-[10px] text-slate-400 block font-medium">Quantity</span>
                      <span className="text-xs font-bold text-slate-700">
                        {selectedNearbyDonation.quantity} {selectedNearbyDonation.quantityUnit}
                      </span>
                    </div>
                  </div>

                  {/* Expiry Alert */}
                  <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-3.5 flex items-start gap-2.5">
                    <Clock className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                    <div>
                      <span className="text-xs font-bold text-rose-800 block">Strict Expiry Threshold</span>
                      <span className="text-[10px] text-rose-600 font-medium">
                        Expires at {new Date(selectedNearbyDonation.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} ({new Date(selectedNearbyDonation.expiryTime).toLocaleDateString()})
                      </span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-slate-500">Item Description</span>
                    <p className="text-xs text-slate-600 leading-relaxed bg-slate-50/30 p-3 rounded-xl border border-slate-100">
                      {selectedNearbyDonation.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Dispatch Address & Contact */}
                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">Collection Address</span>
                        <p className="text-[11px] text-slate-500 leading-normal mt-0.5">{selectedNearbyDonation.pickupAddress}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                      <div>
                        <span className="text-xs font-bold text-slate-700 block">Contact Point</span>
                        <p className="text-[11px] text-slate-500 mt-0.5">{selectedNearbyDonation.contactName} ({selectedNearbyDonation.contactPhone})</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex gap-3">
                  <button
                    onClick={() => setSelectedNearbyDonation(null)}
                    className="flex-1 py-2 border border-slate-200 hover:border-slate-300 text-slate-600 hover:text-slate-800 text-xs font-bold rounded-xl cursor-pointer transition text-center"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      handleActionClick(selectedNearbyDonation, 'claim');
                    }}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer transition shadow shadow-emerald-600/15 flex items-center justify-center gap-1.5"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Claim Now</span>
                  </button>
                </div>
              </div>
            )}
          </div>

        </div>
      )}

      {/* TAB 2: ACTIVE PICKUPS TRACKER */}
      {activeTab === 'active' && (
        <div className="space-y-6">
          {activeClaims.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center shadow-sm max-w-xl mx-auto">
              <ShieldCheck className="w-12 h-12 text-slate-200 mx-auto mb-3" />
              <p className="text-sm font-semibold text-slate-600">No active claims under route</p>
              <p className="text-xs text-slate-400 mt-1">Discover available food listings and hit "Claim" to initialize a pickup.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {activeClaims.map((donation) => {
                const isClaimed = donation.status === 'Claimed';
                const isCollected = donation.status === 'Collected';

                return (
                  <div key={donation.id} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm flex flex-col justify-between space-y-6">
                    {/* Top title info */}
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <span className={`px-2 py-0.5 text-[9px] font-extrabold uppercase rounded shadow-sm text-white ${
                          isClaimed ? 'bg-blue-500' : 'bg-amber-500'
                        }`}>
                          {donation.status}
                        </span>
                        <h3 className="font-display font-bold text-slate-800 text-lg mt-1">{donation.foodName}</h3>
                        <p className="text-xs text-slate-400 mt-0.5">Category: {donation.category} • Est. Meals: {donation.estimatedMeals}</p>
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-500 uppercase bg-slate-100 px-2 py-0.5 rounded">
                        Active Route
                      </span>
                    </div>

                    {/* Progress slider bar */}
                    <div>
                      <div className="flex items-center justify-between text-[9px] font-bold text-slate-400 uppercase mb-1">
                        <span className="text-blue-600">Claimed</span>
                        <span className={isCollected ? 'text-amber-600' : ''}>Collected</span>
                        <span>Delivered</span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden flex">
                        <div className="h-full bg-emerald-500 transition-all" style={{
                          width: isClaimed ? '33.33%' : '66.66%'
                        }} />
                      </div>
                    </div>

                    {/* Detailed donor coordinates and contact info */}
                    <div className="p-4 bg-slate-50 border border-slate-100 rounded-xl space-y-3 text-xs">
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Pickup Logistics (Donor)</div>
                      
                      <div className="font-semibold text-slate-800 text-sm">{donation.donorOrganization}</div>
                      
                      <div className="space-y-1.5 text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>Address: <b>{donation.pickupAddress}</b></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>Contact: <b>{donation.contactName} ({donation.contactPhone})</b></span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>Estimated Expiry: <b className="text-rose-500">{new Date(donation.expiryTime).toLocaleTimeString()}</b></span>
                        </div>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={() => cancelClaim(donation.id)}
                        className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer transition text-center"
                      >
                        Cancel Claim
                      </button>

                      {isClaimed ? (
                        <button
                          onClick={() => handleActionClick(donation, 'collect')}
                          className="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl cursor-pointer transition text-center shadow"
                        >
                          Confirm Collection (Picked Up)
                        </button>
                      ) : (
                        <button
                          onClick={() => handleActionClick(donation, 'deliver')}
                          className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer transition text-center shadow"
                        >
                          Confirm Final Delivery
                        </button>
                      )}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DISTRIBUTION HISTORY LOG */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm">
          <div className="border-b border-slate-50 pb-4 mb-4 flex items-center justify-between">
            <h3 className="font-display font-bold text-slate-800 text-base">Historical NGO Deliveries</h3>
            <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
              Verified records only
            </span>
          </div>

          {completedClaims.length === 0 ? (
            <div className="py-16 text-center flex flex-col items-center">
              <ThumbsUp className="w-12 h-12 text-slate-200 mb-2" />
              <p className="text-sm font-semibold text-slate-600">No deliveries on log yet</p>
              <p className="text-xs text-slate-400 mt-1">Complete your active claims to populate your historic metrics.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 font-bold uppercase text-slate-400 text-[10px]">
                    <th className="p-3">Food Name</th>
                    <th className="p-3">Donor</th>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-center">Meals saved</th>
                    <th className="p-3">Collected Date</th>
                    <th className="p-3">Delivered Date</th>
                    <th className="p-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {completedClaims.map((donation) => (
                    <tr key={donation.id} className="hover:bg-slate-50/40 transition">
                      <td className="p-3 font-semibold text-slate-800">{donation.foodName}</td>
                      <td className="p-3 font-medium">{donation.donorOrganization}</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded font-bold">{donation.category}</span></td>
                      <td className="p-3 text-center font-bold text-emerald-600 font-mono">{donation.estimatedMeals}</td>
                      <td className="p-3 font-mono text-slate-400">{donation.ngoClaim?.collectedAt ? new Date(donation.ngoClaim.collectedAt).toLocaleDateString() : 'N/A'}</td>
                      <td className="p-3 font-mono text-slate-400">{donation.ngoClaim?.deliveredAt ? new Date(donation.ngoClaim.deliveredAt).toLocaleDateString() : 'N/A'}</td>
                      <td className="p-3 italic text-slate-500 max-w-xs truncate">"{donation.ngoClaim?.notes || 'No notes.'}"</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* REUSABLE ACTION NOTES MODAL */}
      {showNotesModal && selectedDonationForAction && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4" style={{ zIndex: 1000 }}>
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-2xl border border-slate-100">
            
            <div className="mb-4">
              <h3 className="text-lg font-display font-bold text-slate-800">
                {modalActionType === 'claim' ? 'Claim Food Rescue' :
                 modalActionType === 'collect' ? 'Confirm Food Collection' : 'Confirm Recipient Delivery'}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {modalActionType === 'claim' ? 'Notify the donor that you are on your way for pickup.' :
                 modalActionType === 'collect' ? 'Are you currently at the donor premises and collected the crates?' : 'Complete the rescue cycle by drops confirmation.'}
              </p>
            </div>

            <form onSubmit={submitClaimAction} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">
                  {modalActionType === 'claim' ? 'Instructions or ETA Notes' :
                   modalActionType === 'collect' ? 'Packaging/Weight Verification Notes (Optional)' : 'Recipient Feedback & Impact Notes'}
                </label>
                <textarea
                  required={modalActionType === 'deliver'} // Recipient feedback required for delivery documentation
                  placeholder={
                    modalActionType === 'claim' ? 'e.g. A volunteer will collect this within 30 minutes in a refrigerated van.' :
                    modalActionType === 'collect' ? 'e.g. Items are packed beautifully, temperatures verified.' : 'e.g. Fed 40 individuals at the Hope soup kitchen. Food was warm and delicious!'
                  }
                  value={claimNotes}
                  onChange={(e) => setClaimNotes(e.target.value)}
                  rows={4}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => { setShowNotesModal(false); setSelectedDonationForAction(null); }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl cursor-pointer transition shadow shadow-emerald-600/10"
                >
                  {modalActionType === 'claim' ? 'Complete Claim' :
                   modalActionType === 'collect' ? 'Confirm Collection' : 'Confirm Delivery'}
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
