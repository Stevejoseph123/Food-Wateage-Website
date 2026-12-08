import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  HeartHandshake, 
  ArrowRight, 
  ShieldCheck, 
  Clock, 
  MapPin, 
  Sparkles, 
  Map, 
  Navigation, 
  Users, 
  Utensils, 
  Layers, 
  Bell, 
  Phone, 
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Award
} from 'lucide-react';
import { mockDb } from '../data/mockDb';
import { Donation } from '../types';
import LeafletMap from './LeafletMap';

interface HomePageProps {
  onEnterPortal: () => void;
}

export default function HomePage({ onEnterPortal }: HomePageProps) {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [activeStep, setActiveStep] = useState<'donor' | 'ngo' | 'admin'>('donor');
  const [selectedDonation, setSelectedDonation] = useState<Donation | null>(null);

  useEffect(() => {
    // Fetch live donations from mock database
    setDonations(mockDb.getDonations().filter(d => d.status === 'Available'));
    
    // Auto-rotate steps every 6 seconds
    const interval = setInterval(() => {
      setActiveStep(current => {
        if (current === 'donor') return 'ngo';
        if (current === 'ngo') return 'admin';
        return 'donor';
      });
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Calculate live statistics
  const totalMealsSaved = mockDb.getDonations()
    .filter(d => d.status === 'Delivered')
    .reduce((acc, curr) => acc + curr.estimatedMeals, 0) + 1420; // adding baseline

  const activeDonorsCount = mockDb.getUsers().filter(u => u.role === 'Donor').length;
  const activeNgosCount = mockDb.getUsers().filter(u => u.role === 'NGO').length;

  return (
    <div className="bg-slate-50 min-h-screen text-slate-800 flex flex-col selection:bg-emerald-600 selection:text-white overflow-x-hidden">
      
      {/* Dynamic Navigation Header */}
      <header className="sticky top-0 z-50 bg-white/70 backdrop-blur-md border-b border-slate-100 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-emerald-600 rounded-xl text-white shadow-md shadow-emerald-600/10">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-extrabold text-xl tracking-tight text-slate-900">FoodRescue TN</span>
              <span className="text-[9px] bg-emerald-50 text-emerald-700 font-extrabold px-1.5 py-0.5 rounded font-mono uppercase tracking-wider">Tamil Nadu</span>
            </div>
            <div className="text-[10px] text-slate-400 font-semibold tracking-wide">SURPLUS REDISTRIBUTION LEDGER</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button 
            onClick={onEnterPortal}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-md hover:shadow-lg hover:scale-102 transform duration-200"
          >
            <span>Launch App Portal</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Hero Presentation */}
      <section className="relative py-20 px-6 overflow-hidden">
        {/* Subtle grid decoration */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-30" />
        
        <div className="max-w-5xl mx-auto text-center relative z-10 space-y-6">
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-100 text-emerald-800 rounded-full text-xs font-bold"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Open World Spatial Logistics Coordination</span>
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl md:text-6xl font-display font-extrabold text-slate-900 tracking-tight leading-none max-w-4xl mx-auto"
          >
            Redistributing <span className="text-emerald-600 underline decoration-emerald-200 decoration-wavy">Surplus Food</span> Across Tamil Nadu
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-sm md:text-base text-slate-500 max-w-2xl mx-auto leading-relaxed"
          >
            A high-fidelity spatial platform linking verified catering hubs, wedding banquets, and sweet bakeries to shelter networks. Minimize waste, maximize nourishment, documented through instant digital handshakes.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-wrap justify-center gap-4 pt-4"
          >
            <button 
              onClick={onEnterPortal}
              className="px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-600/10 hover:shadow-emerald-600/25 transition cursor-pointer flex items-center gap-2 group"
            >
              <span>Explore Live Surplus Listings</span>
              <ChevronRight className="w-4 h-4 transition group-hover:translate-x-1" />
            </button>
            <a 
              href="#how-it-works"
              className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-semibold text-sm rounded-xl shadow-xs transition"
            >
              How It Works
            </a>
          </motion.div>
        </div>
      </section>

      {/* Live Impact Statistics Bento Grid */}
      <section className="px-6 max-w-5xl mx-auto w-full pb-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs flex flex-col justify-between hover:border-emerald-100 transition duration-300">
            <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl w-fit">
              <Utensils className="w-5 h-5" />
            </div>
            <div className="mt-6">
              <div className="text-3xl font-display font-black text-slate-900 tracking-tight">
                {totalMealsSaved.toLocaleString()}+
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Meals Re-routed</div>
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs flex flex-col justify-between hover:border-emerald-100 transition duration-300">
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl w-fit">
              <Award className="w-5 h-5" />
            </div>
            <div className="mt-6">
              <div className="text-3xl font-display font-black text-slate-900 tracking-tight">
                {activeDonorsCount} Verified
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Donor Outlets</div>
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs flex flex-col justify-between hover:border-emerald-100 transition duration-300">
            <div className="p-2.5 bg-amber-50 text-amber-600 rounded-xl w-fit">
              <Users className="w-5 h-5" />
            </div>
            <div className="mt-6">
              <div className="text-3xl font-display font-black text-slate-900 tracking-tight">
                {activeNgosCount} Active
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Shelter Networks</div>
            </div>
          </div>

          <div className="bg-white border border-slate-100 p-6 rounded-2xl shadow-xs flex flex-col justify-between hover:border-emerald-100 transition duration-300">
            <div className="p-2.5 bg-rose-50 text-rose-600 rounded-xl w-fit">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="mt-6">
              <div className="text-3xl font-display font-black text-slate-900 tracking-tight">
                Tamil Nadu
              </div>
              <div className="text-xs font-semibold text-slate-500 mt-1">Primary Region Focus</div>
            </div>
          </div>
        </div>
      </section>

      {/* OPEN WORLD SECTION: Public Live Map Tracker of Tamil Nadu */}
      <section className="px-6 py-16 bg-slate-900 text-white relative">
        <div className="max-w-5xl mx-auto">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-4">
            <div>
              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 font-extrabold px-2 py-0.5 rounded uppercase tracking-wider font-mono">
                Live Public Feed
              </span>
              <h2 className="text-2xl md:text-3xl font-display font-bold mt-2 tracking-tight">
                Real-time Surplus Food Ledger Map
              </h2>
              <p className="text-slate-400 text-xs md:text-sm mt-1 max-w-xl">
                Browse food rescue needs available right now across Chennai & Tamil Nadu. This is a public transparent ledger for citizens to verify supply metrics.
              </p>
            </div>
            
            <div className="text-right shrink-0">
              <span className="text-xs text-slate-400 font-mono font-bold block">ACTIVE LISTINGS IN TAMIL NADU:</span>
              <span className="text-xl font-display font-extrabold text-emerald-400 font-mono">{donations.length} Available</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Live listings sidebar list */}
            <div className="lg:col-span-4 space-y-4 max-h-[480px] overflow-y-auto pr-2 custom-scrollbar">
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Available Food Outlets</div>
              
              {donations.length === 0 ? (
                <div className="bg-slate-800/40 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500">
                  No listings found. Tap database reset in the app portal to seed fresh Tamil Nadu listings.
                </div>
              ) : (
                donations.map(donation => (
                  <button
                    key={donation.id}
                    onClick={() => setSelectedDonation(donation)}
                    className={`w-full text-left p-4 rounded-xl border text-xs transition duration-200 cursor-pointer flex gap-3 ${
                      selectedDonation?.id === donation.id 
                        ? 'bg-emerald-950/40 border-emerald-500 text-white' 
                        : 'bg-slate-800/20 border-slate-800 text-slate-300 hover:bg-slate-800/40 hover:text-white'
                    }`}
                  >
                    <div className="w-12 h-12 rounded bg-slate-800 overflow-hidden shrink-0">
                      <img src={donation.photoUrl} alt={donation.foodName} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold truncate text-white">{donation.foodName}</div>
                      <div className="text-[10px] text-slate-400 truncate mt-0.5">{donation.donorOrganization}</div>
                      <div className="flex items-center gap-3 mt-1.5 text-[9px] text-emerald-400 font-semibold font-mono">
                        <span>Meals: {donation.estimatedMeals}</span>
                        <span>•</span>
                        <span>Exp: {new Date(donation.expiryTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Embed Leaflet map */}
            <div className="lg:col-span-8 h-[400px] lg:h-[480px] rounded-2xl overflow-hidden border border-slate-800 relative shadow-2xl">
              <LeafletMap 
                mode="multi-browse"
                center={{ lat: 13.0827, lng: 80.2707 }} // Chennai, TN center
                donations={mockDb.getDonations()}
                selectedLocation={selectedDonation ? { lat: selectedDonation.latitude, lng: selectedDonation.longitude } : undefined}
                ngoLocation={{ lat: 13.0332, lng: 80.2754 }} // NGO Hub coordinate indicator
              />
              <div className="absolute bottom-4 left-4 z-10 bg-slate-900/90 backdrop-blur-xs border border-slate-800 px-3 py-1.5 rounded-lg text-[10px] font-mono text-slate-400 flex items-center gap-2">
                <span className="w-2 h-2 bg-emerald-500 rounded-full animate-ping" />
                <span>TN Rescue Map System Active</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* HOW IT WORKS ILLUSTRATIVE STEPS */}
      <section id="how-it-works" className="py-20 px-6 max-w-5xl mx-auto w-full">
        <div className="text-center space-y-3 mb-16">
          <span className="text-[10px] font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">
            Platform Workflow
          </span>
          <h2 className="text-3xl font-display font-extrabold tracking-tight text-slate-900">
            How The Ecosystem Synchronizes
          </h2>
          <p className="text-slate-500 text-sm max-w-xl mx-auto leading-relaxed">
            A three-way system bringing transparency, safety, and operational speed to food redistribution logistics.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 p-1 rounded-xl max-w-md mx-auto mb-10">
          <button
            onClick={() => setActiveStep('donor')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              activeStep === 'donor' ? 'bg-white text-emerald-950 shadow-xs' : 'text-slate-500'
            }`}
          >
            1. Surplus Donors
          </button>
          <button
            onClick={() => setActiveStep('ngo')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              activeStep === 'ngo' ? 'bg-white text-emerald-950 shadow-xs' : 'text-slate-500'
            }`}
          >
            2. Rescue NGOs
          </button>
          <button
            onClick={() => setActiveStep('admin')}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition cursor-pointer ${
              activeStep === 'admin' ? 'bg-white text-emerald-950 shadow-xs' : 'text-slate-500'
            }`}
          >
            3. Control Admins
          </button>
        </div>

        {/* Animated Step Panels */}
        <div className="bg-white border border-slate-100 p-8 rounded-2xl shadow-sm min-h-[300px] flex items-center">
          <AnimatePresence mode="wait">
            {activeStep === 'donor' && (
              <motion.div
                key="donor"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
              >
                <div className="space-y-4">
                  <div className="text-[10px] font-bold text-emerald-600 uppercase font-mono">OUTLET LISTING ENGINE</div>
                  <h3 className="text-2xl font-display font-extrabold text-slate-900">Publish Surplus Food Instantly</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Bakeries, wedding planners, and caterers register their excess stock, specifying detailed packaging formats, accurate estimated servings, and precise Leaflet coordinates.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Input preparation dates & strict food expiration timelines.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Upload clear photos to prove packaging conditions.</span>
                    </li>
                  </ul>
                </div>
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 font-mono text-[10px] text-slate-600 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-800">CATERER LEDGER ENTRY</span>
                    <span className="text-emerald-600 font-bold">● ONLINE</span>
                  </div>
                  <div>ID: don_7493</div>
                  <div>Source: Saravana Catering Service, Chennai</div>
                  <div>Food: Vegetable Biryani (~80 Meals)</div>
                  <div>Coordinates: 13.0425, 80.2618</div>
                  <div className="text-amber-600 font-bold">Expiry: Today at 4:30 PM</div>
                </div>
              </motion.div>
            )}

            {activeStep === 'ngo' && (
              <motion.div
                key="ngo"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
              >
                <div className="space-y-4">
                  <div className="text-[10px] font-bold text-emerald-600 uppercase font-mono">RECIPIENT FLEET ACTIONS</div>
                  <h3 className="text-2xl font-display font-extrabold text-slate-900">Map Routing & Safe Pickups</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Registered NGOs view their distance to available food items. After claiming an item, they log cold-chain collections, update physical delivery logs, and record beneficiaries.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Map shows precise distances in kilometers.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Automated email confirmations keep donor hubs notified.</span>
                    </li>
                  </ul>
                </div>
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 font-mono text-[10px] text-slate-600 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-800">NGO ROUTING CARD</span>
                    <span className="text-blue-600 font-bold">● CLAIMED</span>
                  </div>
                  <div>NGO: Anbu Karangal Shelter</div>
                  <div>Route Distance: 3.2 km from hub</div>
                  <div>Estimated Arrival Time: 25 mins</div>
                  <div className="text-blue-600 font-bold">Automatic Notification Dispatched to Donor Email</div>
                </div>
              </motion.div>
            )}

            {activeStep === 'admin' && (
              <motion.div
                key="admin"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center"
              >
                <div className="space-y-4">
                  <div className="text-[10px] font-bold text-emerald-600 uppercase font-mono">SYSTEM INTEGRITY ENGINE</div>
                  <h3 className="text-2xl font-display font-extrabold text-slate-900">Security Rules & Audit Logs</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Headquarter Administrators review new registration credentials, verify corporate licensing, monitor real-time audit ledger actions, and track overall county food security analytics.
                  </p>
                  <ul className="space-y-2 text-xs text-slate-600">
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Full system audit trail protects logistics integrity.</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Approve or suspend donors based on sanitation ratings.</span>
                    </li>
                  </ul>
                </div>
                <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 font-mono text-[10px] text-slate-600 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-800">AUDIT LEDGER ENTRIES</span>
                    <span className="text-indigo-600 font-bold">● SECURE</span>
                  </div>
                  <div>[15:32:01] REG_APPROVE: Approved Annakili Bakery sweets outlet</div>
                  <div>[15:45:10] TRANS_DELIVER: Verified delivery of 50 meals</div>
                  <div className="text-indigo-600 font-bold">Ledger Hash: sha256_9c2b9a7f340...</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* CALL TO ACTION AREA */}
      <section className="bg-emerald-900 text-white py-16 px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,#059669,transparent)] opacity-40" />
        <div className="max-w-2xl mx-auto space-y-6 relative z-10">
          <h2 className="text-3xl md:text-4xl font-display font-bold tracking-tight">Ready to join the FoodRescue TN Network?</h2>
          <p className="text-emerald-100 text-xs md:text-sm leading-relaxed max-w-lg mx-auto">
            Experience our simulated regional network right now. Launch the app portal to access the multi-role developer testing playground.
          </p>
          <div className="pt-2">
            <button 
              onClick={onEnterPortal}
              className="px-6 py-3.5 bg-white text-emerald-950 font-bold text-sm rounded-xl hover:bg-emerald-50 transition cursor-pointer shadow-lg inline-flex items-center gap-2"
            >
              <span>Launch Developer Dashboard</span>
              <ArrowRight className="w-4 h-4 text-emerald-950" />
            </button>
          </div>
        </div>
      </section>

      {/* Compact Institutional Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-12 px-6 text-center text-xs space-y-4">
        <div className="flex justify-center gap-6 text-slate-400 font-medium">
          <a href="#" className="hover:text-white transition">About Project</a>
          <span>•</span>
          <a href="#" className="hover:text-white transition">Tamil Nadu Directorate</a>
          <span>•</span>
          <a href="#" className="hover:text-white transition">Spatial API Docs</a>
        </div>
        <p className="text-[11px] text-slate-500 max-w-md mx-auto leading-relaxed">
          FoodRescue TN is an open world pilot developed with Leaflet mapping software, running in an offline-simulated browser sandbox environment. Created to ensure zero food waste.
        </p>
      </footer>

    </div>
  );
}
