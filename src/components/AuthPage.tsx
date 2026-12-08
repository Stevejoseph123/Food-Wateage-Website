import { useState, useEffect, FormEvent } from 'react';
import { mockDb, initializeDb } from '../data/mockDb';
import { User, UserRole, UserStatus } from '../types';
import { Shield, Sparkles, Building2, MapPin, Eye, EyeOff, Lock, Mail, Phone, User as UserIcon, LogIn, HeartHandshake } from 'lucide-react';
import { triggerEmailSimulation } from './NotificationPanel';
import LeafletMap from './LeafletMap';

interface AuthPageProps {
  onLoginSuccess: (user: User) => void;
  onBackToHome?: () => void;
}

export default function AuthPage({ onLoginSuccess, onBackToHome }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<UserRole>('Donor');
  
  // Login form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  // Registration form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState(13.0827);
  const [lng, setLng] = useState(80.2707);
  
  // Forgot Password state
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetCompleted, setResetCompleted] = useState(false);
  const [newPassword, setNewPassword] = useState('');

  // General state
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    initializeDb();
  }, []);

  const handleLogin = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!loginEmail || !loginPassword) {
      setError('Please provide your email and password.');
      return;
    }

    const users = mockDb.getUsers();
    const foundUser = users.find(u => u.email.toLowerCase() === loginEmail.toLowerCase());

    if (!foundUser) {
      setError('Invalid email or password.');
      return;
    }

    // Checking status
    if (foundUser.status === 'pending' && foundUser.role !== 'Admin') {
      setError('Your registration is pending administrator approval. Please wait for confirmation.');
      return;
    }
    if (foundUser.status === 'rejected') {
      setError('Your application has been declined by the system administrators.');
      return;
    }

    // Success login
    mockDb.setCurrentUser(foundUser);
    mockDb.addAuditLog(foundUser.id, foundUser.name, foundUser.role, 'USER_LOGIN', `Logged in successfully.`);
    onLoginSuccess(foundUser);
  };

  const handleRegister = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!email || !password || !fullName || !orgName || !phone || !address) {
      setError('Please fill in all required fields.');
      return;
    }

    const users = mockDb.getUsers();
    if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
      setError('An account with this email already exists.');
      return;
    }

    const defaultStatus: UserStatus = mockDb.getSettings().approvalRequired ? 'pending' : 'approved';

    const newUser: User = {
      id: `usr_${Date.now()}`,
      email: email.toLowerCase(),
      name: fullName,
      role,
      status: defaultStatus,
      organizationName: orgName,
      phone,
      address,
      joinedAt: new Date().toISOString(),
      avatarUrl: `https://images.unsplash.com/photo-${role === 'Donor' ? '1486406146926-c627a92ad1ab?w=150' : '1593113598332-cd288d649433?w=150'}`,
      rating: 5.0,
      latitude: lat,
      longitude: lng
    };

    const updatedUsers = [...users, newUser];
    mockDb.saveUsers(updatedUsers);

    // Audit logs
    mockDb.addAuditLog(newUser.id, newUser.name, newUser.role, 'USER_REGISTER', `Registered as a new ${role}. Status is ${defaultStatus}.`);

    // Simulate Resend Welcome Email
    triggerEmailSimulation(
      newUser.email,
      'Welcome to FoodRescue — Application Received',
      `Hello ${newUser.name},\n\nWe have received your application to join FoodRescue as a ${newUser.role}.\nYour account is currently: ${defaultStatus.toUpperCase()}.\n${
        defaultStatus === 'pending' 
          ? 'An administrator will review your credentials and approve your account shortly.' 
          : 'You can now log in and start using the platform!'
      }\n\nBest regards,\nThe FoodRescue Team`
    );

    // Also alert the admin
    const admins = users.filter(u => u.role === 'Admin');
    admins.forEach(admin => {
      mockDb.addNotification(
        admin.id,
        'New Account Application',
        `${newUser.name} is waiting for approval to join as a ${newUser.role} (${newUser.organizationName}).`,
        'warning'
      );
    });

    if (defaultStatus === 'pending') {
      setSuccess('Registration successful! Your application is pending administrator approval. An email notification has been triggered.');
      setIsLogin(true);
      // Clean register states
      setLoginEmail(email);
    } else {
      setSuccess('Account created and approved! You can now log in.');
      setIsLogin(true);
      setLoginEmail(email);
    }
  };

  const handleForgotPassword = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!forgotEmail) {
      setError('Please input your email.');
      return;
    }

    const users = mockDb.getUsers();
    const foundUser = users.find(u => u.email.toLowerCase() === forgotEmail.toLowerCase());

    if (!foundUser) {
      setError('We could not find an account with that email.');
      return;
    }

    // Trigger simulation of Resend password reset email
    triggerEmailSimulation(
      foundUser.email,
      'Reset Your FoodRescue Password',
      `Hello ${foundUser.name},\n\nYou requested to reset your password. Use the verification wizard in the app to configure your new credentials.\n\nYour reset link: https://foodrescue.org/auth/reset`
    );

    setSuccess('Password reset link simulated and sent! Use the fields below to finalize.');
    setResetCompleted(true);
  };

  const handleResetPassword = (e: FormEvent) => {
    e.preventDefault();
    if (!newPassword) {
      setError('Please input your new password.');
      return;
    }
    setSuccess('Password has been successfully updated! You can now log in.');
    setShowForgotPassword(false);
    setResetCompleted(false);
    setIsLogin(true);
  };

  return (
    <div className="min-h-screen flex items-stretch bg-slate-50 font-sans">
      
      {/* Left Graphical Promo Slider */}
      <div className="hidden lg:flex w-1/2 bg-emerald-950 text-white relative flex-col justify-between p-12 overflow-hidden border-r border-emerald-900">
        <div className="absolute inset-0 bg-radial-gradient from-emerald-900/50 via-emerald-950 to-emerald-950 opacity-90" />
        
        {/* Abstract organic SVG shapes */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full filter blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-teal-500/10 rounded-full filter blur-3xl -ml-20 -mb-20" />

        <div className="relative flex items-center gap-2">
          <div className="p-2 bg-emerald-500 rounded-xl">
            <HeartHandshake className="w-6 h-6 text-emerald-950" />
          </div>
          <span className="font-display font-bold text-2xl tracking-tight text-emerald-100">FoodRescue</span>
        </div>

        <div className="relative max-w-lg my-auto">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-900/60 border border-emerald-800 text-emerald-300 rounded-full text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" /> Over 15,000+ meals rescued
          </div>
          <h1 className="text-4xl xl:text-5xl font-display font-bold leading-tight tracking-tight text-white mb-6">
            Connecting surplus food with those who need it most.
          </h1>
          <p className="text-lg text-emerald-200/80 leading-relaxed mb-8">
            Restaurants, bakeries, and events can easily dispatch fresh surplus food to nearby verified shelters, kitchens, and families. 100% transparent tracking.
          </p>

          <div className="grid grid-cols-3 gap-6 pt-8 border-t border-emerald-900">
            <div>
              <div className="text-3xl font-display font-bold text-white">450+</div>
              <div className="text-xs text-emerald-300 font-medium uppercase tracking-wider mt-1">Donors</div>
            </div>
            <div>
              <div className="text-3xl font-display font-bold text-white">120+</div>
              <div className="text-xs text-emerald-300 font-medium uppercase tracking-wider mt-1">NGO Partners</div>
            </div>
            <div>
              <div className="text-3xl font-display font-bold text-white">99.2%</div>
              <div className="text-xs text-emerald-300 font-medium uppercase tracking-wider mt-1">Pickup Rate</div>
            </div>
          </div>
        </div>

        <div className="relative text-xs text-emerald-400 font-mono">
          © 2026 FoodRescue Inc. Built for environmental & community resilience.
        </div>
      </div>

      {/* Right Login / Register / Reset Forms */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="w-full max-w-md bg-white p-8 rounded-2xl border border-slate-100 shadow-xl shadow-slate-100/50">
          
          {onBackToHome && (
            <button 
              onClick={onBackToHome}
              className="mb-6 flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 hover:text-emerald-700 cursor-pointer transition"
            >
              <span>← Back to Public Site</span>
            </button>
          )}

          {/* Logo for mobile */}
          <div className="flex lg:hidden items-center justify-center gap-2 mb-8">
            <div className="p-1.5 bg-emerald-500 rounded-lg text-white">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight text-emerald-950">FoodRescue</span>
          </div>

          {/* Tab Selector */}
          {!showForgotPassword && (
            <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                  isLogin ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}
                className={`flex-1 py-2 rounded-lg text-sm font-semibold transition ${
                  !isLogin ? 'bg-white text-emerald-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>
          )}

          {/* Form Title */}
          <div className="mb-6">
            <h2 className="text-2xl font-display font-bold text-slate-800">
              {showForgotPassword 
                ? 'Reset Password' 
                : isLogin 
                  ? 'Welcome Back' 
                  : `Join FoodRescue as ${role === 'Donor' ? 'a Donor' : 'an NGO'}`
              }
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              {showForgotPassword
                ? 'Request a recovery link or supply your new credentials'
                : isLogin
                  ? 'Access your food rescue dashboard, view audits & notifications'
                  : 'Submit your credentials for verification.'
              }
            </p>
          </div>

          {/* Info Alerts */}
          {error && (
            <div className="p-3.5 mb-4 bg-rose-50 border border-rose-100 rounded-xl text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}
          {success && (
            <div className="p-3.5 mb-4 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-700 font-medium">
              {success}
            </div>
          )}

          {/* FORGOT PASSWORD SCREEN */}
          {showForgotPassword ? (
            <div className="space-y-4">
              {!resetCompleted ? (
                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Email address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl cursor-pointer transition shadow shadow-emerald-600/10"
                  >
                    Send simulated Reset Link
                  </button>
                </form>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">New Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="password"
                        required
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                        placeholder="••••••••"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl cursor-pointer transition"
                  >
                    Apply New Password
                  </button>
                </form>
              )}
              <button
                type="button"
                onClick={() => { setShowForgotPassword(false); setResetCompleted(false); setError(''); setSuccess(''); }}
                className="w-full text-center text-xs text-slate-500 hover:text-emerald-600 font-semibold mt-2 cursor-pointer transition"
              >
                Back to Login
              </button>
            </div>
          ) : isLogin ? (
            
            /* LOGIN FORM */
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Email address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    placeholder="john@example.com"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-semibold text-slate-500 uppercase">Password</label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    className="text-xs text-slate-400 hover:text-emerald-600 font-medium cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl cursor-pointer transition shadow shadow-emerald-600/10 flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" /> Sign In
              </button>

              <div className="pt-4 border-t border-slate-50">
                <p className="text-center text-xs text-slate-400 font-medium">Demo accounts for quick testing:</p>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => { setLoginEmail('admin@foodrescue.org'); setLoginPassword('admin123'); }}
                    className="py-1 px-2 bg-slate-100 hover:bg-slate-200 rounded text-[10px] text-slate-700 font-semibold text-center cursor-pointer transition"
                  >
                    Admin Account
                  </button>
                  <button
                    type="button"
                    onClick={() => { setLoginEmail('donor@bakery.com'); setLoginPassword('donor123'); }}
                    className="py-1 px-2 bg-slate-100 hover:bg-slate-200 rounded text-[10px] text-slate-700 font-semibold text-center cursor-pointer transition"
                  >
                    Donor Account
                  </button>
                  <button
                    type="button"
                    onClick={() => { setLoginEmail('ngo@care.org'); setLoginPassword('ngo123'); }}
                    className="py-1 px-2 bg-slate-100 hover:bg-slate-200 rounded text-[10px] text-slate-700 font-semibold text-center cursor-pointer transition"
                  >
                    NGO Account
                  </button>
                </div>
              </div>
            </form>
          ) : (
            
            /* REGISTRATION FORM */
            <form onSubmit={handleRegister} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              {/* Role selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">I want to register as a:</label>
                <div className="flex gap-4">
                  <label className="flex-1 flex items-center justify-between p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50/50 transition">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Building2 className="w-4 h-4 text-emerald-600" /> Donor
                    </span>
                    <input
                      type="radio"
                      name="role"
                      checked={role === 'Donor'}
                      onChange={() => setRole('Donor')}
                      className="accent-emerald-600"
                    />
                  </label>
                  <label className="flex-1 flex items-center justify-between p-3 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50/50 transition">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Shield className="w-4 h-4 text-emerald-600" /> NGO
                    </span>
                    <input
                      type="radio"
                      name="role"
                      checked={role === 'NGO'}
                      onChange={() => setRole('NGO')}
                      className="accent-emerald-600"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Organization Name</label>
                <div className="relative">
                  <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    placeholder={role === 'Donor' ? 'Golden Loaf Bakery' : 'Food For All Shelter'}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Contact Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    placeholder="Jane Doe"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Email address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      placeholder="jane@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Phone Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    placeholder="••••••••"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Street Address</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:bg-white transition"
                    placeholder="100 Van Ness Ave, San Francisco, CA"
                  />
                </div>
              </div>

              {/* Map coordinate picker inside Register Form */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-xs font-semibold text-slate-500 uppercase">Pin exact location on map</label>
                  <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
                    lat: {lat.toFixed(4)}, lng: {lng.toFixed(4)}
                  </span>
                </div>
                <div className="h-40 rounded-xl overflow-hidden border border-slate-200">
                  <LeafletMap 
                    mode="picker" 
                    center={{ lat: 37.7749, lng: -122.4194 }} 
                    selectedLocation={{ lat, lng }} 
                    onLocationSelect={(lt, ln) => {
                      setLat(lt);
                      setLng(ln);
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm rounded-xl cursor-pointer transition shadow shadow-emerald-600/10"
              >
                Submit Application
              </button>
            </form>
          )}

        </div>
      </div>

    </div>
  );
}
