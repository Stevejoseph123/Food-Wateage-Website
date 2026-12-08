import { User, Donation, NGOClaim, Notification, AuditLog, SystemSettings, DonationStatus, UserRole } from '../types';

// Constants for initial seed positions in Tamil Nadu (Chennai)
const TN_CENTER = { lat: 13.0827, lng: 80.2707 };

const SEED_USERS: User[] = [
  {
    id: 'usr_admin',
    email: 'admin@foodrescue.org',
    name: 'Sarah Jenkins',
    role: 'Admin',
    status: 'approved',
    organizationName: 'FoodRescue Tamil Nadu HQ',
    phone: '+91 94440 12345',
    address: 'Ezhilagam, Chepauk, Chennai, Tamil Nadu 600005',
    joinedAt: '2026-01-10T12:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
  },
  {
    id: 'usr_donor_1',
    email: 'donor@bakery.com',
    name: 'Karthik Raja',
    role: 'Donor',
    status: 'approved',
    organizationName: "Annakili Sweets & Bakery",
    phone: '+91 98401 23456',
    address: '12, Gandhi Irwin Road, Egmore, Chennai, Tamil Nadu 600008',
    joinedAt: '2026-03-15T09:30:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
    rating: 4.8,
    latitude: 13.0815,
    longitude: 80.2582,
  },
  {
    id: 'usr_donor_2',
    email: 'marry@marriagehall.com',
    name: 'Ananya Sharma',
    role: 'Donor',
    status: 'pending',
    organizationName: 'Amudha Banquet Hall',
    phone: '+91 98402 34567',
    address: '88, Arcot Rd, Kodambakkam, Chennai, Tamil Nadu 600024',
    joinedAt: '2026-07-11T14:20:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150',
    rating: 4.2,
    latitude: 13.0485,
    longitude: 80.2214,
  },
  {
    id: 'usr_donor_3',
    email: 'catering@gourmet.com',
    name: 'Suresh Kumar',
    role: 'Donor',
    status: 'approved',
    organizationName: 'Saravana Catering Service',
    phone: '+91 98403 45678',
    address: '15, Radhakrishnan Salai, Mylapore, Chennai, Tamil Nadu 600004',
    joinedAt: '2026-05-01T10:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
    rating: 4.9,
    latitude: 13.0425,
    longitude: 80.2618,
  },
  {
    id: 'usr_ngo_1',
    email: 'ngo@care.org',
    name: 'Michael Chang',
    role: 'NGO',
    status: 'approved',
    organizationName: 'Anbu Karangal Shelter',
    phone: '+91 94441 55555',
    address: '52, Santhome High Road, Mylapore, Chennai, Tamil Nadu 600004',
    joinedAt: '2026-02-20T08:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
    rating: 4.7,
    latitude: 13.0332,
    longitude: 80.2754,
  },
  {
    id: 'usr_ngo_2',
    email: 'ngo@kids.org',
    name: 'Elena Rostova',
    role: 'NGO',
    status: 'pending',
    organizationName: 'Tamil Nadu Youth Development Council',
    phone: '+91 94442 66666',
    address: '24, Cathedral Road, Gopalapuram, Chennai, Tamil Nadu 600086',
    joinedAt: '2026-07-12T16:45:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    rating: 4.5,
    latitude: 13.0455,
    longitude: 80.2514,
  },
  {
    id: 'usr_ngo_3',
    email: 'community@kitchen.org',
    name: 'Robert Vance',
    role: 'NGO',
    status: 'approved',
    organizationName: 'Chennai Community Kitchen',
    phone: '+91 94443 00000',
    address: '11, Harrington Road, Chetpet, Chennai, Tamil Nadu 600031',
    joinedAt: '2026-04-10T11:00:00Z',
    avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
    rating: 4.9,
    latitude: 13.0691,
    longitude: 80.2372,
  }
];

const SEED_DONATIONS: Donation[] = [
  {
    id: 'don_1',
    donorId: 'usr_donor_1',
    donorName: 'Karthik Raja',
    donorOrganization: "Annakili Sweets & Bakery",
    foodName: 'Fresh Idli, Sambhar & Chutney',
    category: 'Cooked Meal',
    quantity: 15,
    quantityUnit: 'kg',
    estimatedMeals: 50,
    description: 'Hot steamed idlis served with home-style sambhar and tomato chutney. Packed in insulated food containers.',
    prepDate: '2026-07-13T06:00:00Z',
    expiryTime: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(), // expires in 6 hours
    pickupAddress: '12, Gandhi Irwin Road, Egmore, Chennai, Tamil Nadu 600008',
    contactName: 'Karthik Raja',
    contactPhone: '+91 98401 23456',
    photoUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=400',
    status: 'Available',
    latitude: 13.0815,
    longitude: 80.2582,
    createdAt: '2026-07-13T07:00:00Z',
  },
  {
    id: 'don_2',
    donorId: 'usr_donor_3',
    donorName: 'Suresh Kumar',
    donorOrganization: 'Saravana Catering Service',
    foodName: 'Vegetable Biryani & Onion Raita',
    category: 'Cooked Meal',
    quantity: 80,
    quantityUnit: 'portions',
    estimatedMeals: 80,
    description: 'Aromatic basmati rice vegetable biryani cooked with rich spices, paired with cool raita. Kept hot in large caterer containers.',
    prepDate: '2026-07-13T12:00:00Z',
    expiryTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // expires in 4 hours
    pickupAddress: '15, Radhakrishnan Salai, Mylapore, Chennai, Tamil Nadu 600004',
    contactName: 'Suresh Kumar',
    contactPhone: '+91 98403 45678',
    photoUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400',
    status: 'Available',
    latitude: 13.0425,
    longitude: 80.2618,
    createdAt: '2026-07-13T12:30:00Z',
  },
  {
    id: 'don_3',
    donorId: 'usr_donor_1',
    donorName: 'Karthik Raja',
    donorOrganization: "Annakili Sweets & Bakery",
    foodName: 'Assorted Dal, Rice & Atta Packets',
    category: 'Dry Groceries',
    quantity: 40,
    quantityUnit: 'packs',
    estimatedMeals: 120,
    description: 'Unopened packets of Toor Dal, Ponni Rice, and Ashirvaad Atta. Kept in clean dry inventory storage.',
    prepDate: '2026-07-10T10:00:00Z',
    expiryTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
    pickupAddress: '12, Gandhi Irwin Road, Egmore, Chennai, Tamil Nadu 600008',
    contactName: 'Karthik Raja',
    contactPhone: '+91 98401 23456',
    photoUrl: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb19675?w=400',
    status: 'Claimed',
    latitude: 13.0815,
    longitude: 80.2582,
    createdAt: '2026-07-12T09:00:00Z',
    ngoClaim: {
      id: 'clm_1',
      donationId: 'don_3',
      ngoId: 'usr_ngo_1',
      ngoName: 'Anbu Karangal Shelter',
      claimedAt: '2026-07-12T14:00:00Z',
      status: 'Claimed',
      notes: 'Our volunteers will pick this up tomorrow at 10 AM.'
    }
  },
  {
    id: 'don_4',
    donorId: 'usr_donor_3',
    donorName: 'Suresh Kumar',
    donorOrganization: 'Saravana Catering Service',
    foodName: 'Aavin Whole Milk & Curd Packs',
    category: 'Dairy',
    quantity: 30,
    quantityUnit: 'packets',
    estimatedMeals: 60,
    description: 'Fresh unopened milk packets and curd cups. Kept refrigerated but near expiration date.',
    prepDate: '2026-07-11T08:00:00Z',
    expiryTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // expired 2 hours ago
    pickupAddress: '15, Radhakrishnan Salai, Mylapore, Chennai, Tamil Nadu 600004',
    contactName: 'Suresh Kumar',
    contactPhone: '+91 98403 45678',
    photoUrl: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?w=400',
    status: 'Expired',
    latitude: 13.0425,
    longitude: 80.2618,
    createdAt: '2026-07-11T09:00:00Z',
  },
  {
    id: 'don_5',
    donorId: 'usr_donor_1',
    donorName: 'Karthik Raja',
    donorOrganization: "Annakili Sweets & Bakery",
    foodName: 'Veg Sandwiches and Kesari Cupcakes',
    category: 'Bakery',
    quantity: 20,
    quantityUnit: 'boxes',
    estimatedMeals: 20,
    description: 'Freshly prepared cucumber tomato sandwiches and traditional Rava Kesari cupcakes. Prepared this morning, kept cold.',
    prepDate: '2026-07-12T08:00:00Z',
    expiryTime: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // expired yesterday
    pickupAddress: '12, Gandhi Irwin Road, Egmore, Chennai, Tamil Nadu 600008',
    contactName: 'Karthik Raja',
    contactPhone: '+91 98401 23456',
    photoUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400',
    status: 'Delivered',
    latitude: 13.0815,
    longitude: 80.2582,
    createdAt: '2026-07-12T08:30:00Z',
    ngoClaim: {
      id: 'clm_2',
      donationId: 'don_5',
      ngoId: 'usr_ngo_1',
      ngoName: 'Anbu Karangal Shelter',
      claimedAt: '2026-07-12T09:00:00Z',
      collectedAt: '2026-07-12T11:00:00Z',
      deliveredAt: '2026-07-12T11:30:00Z',
      status: 'Delivered',
      notes: 'Perfect condition, fed 20 children successfully!'
    }
  }
];

const SEED_NOTIFICATIONS = (userId: string): Notification[] => [
  {
    id: 'not_1',
    userId,
    title: 'Welcome to FoodRescue!',
    message: 'Your account has been fully approved and activated. Thank you for joining our mission to save food.',
    type: 'success',
    isRead: false,
    createdAt: new Date().toISOString()
  }
];

const SEED_LOGS: AuditLog[] = [
  {
    id: 'log_1',
    userId: 'usr_admin',
    userName: 'Sarah Jenkins',
    role: 'Admin',
    action: 'USER_APPROVAL',
    details: 'Approved donor Baker\'s Delight (usr_donor_1)',
    timestamp: '2026-03-15T09:30:00Z',
  },
  {
    id: 'log_2',
    userId: 'usr_admin',
    userName: 'Sarah Jenkins',
    role: 'Admin',
    action: 'USER_APPROVAL',
    details: 'Approved NGO Hope Shelter (usr_ngo_1)',
    timestamp: '2026-02-20T08:00:00Z',
  },
  {
    id: 'log_3',
    userId: 'usr_donor_1',
    userName: 'Marco Rossi',
    role: 'Donor',
    action: 'DONATION_CREATE',
    details: 'Created fresh sourdough donation (don_1)',
    timestamp: '2026-07-13T07:00:00Z',
  }
];

const DEFAULT_SETTINGS: SystemSettings = {
  resendApiKey: '',
  approvalRequired: true,
  emailNotificationsEnabled: false,
  maxDistanceKm: 15
};

export const initializeDb = () => {
  if (!localStorage.getItem('fr_users')) {
    localStorage.setItem('fr_users', JSON.stringify(SEED_USERS));
  }
  if (!localStorage.getItem('fr_donations')) {
    localStorage.setItem('fr_donations', JSON.stringify(SEED_DONATIONS));
  }
  if (!localStorage.getItem('fr_settings')) {
    localStorage.setItem('fr_settings', JSON.stringify(DEFAULT_SETTINGS));
  }
  if (!localStorage.getItem('fr_logs')) {
    localStorage.setItem('fr_logs', JSON.stringify(SEED_LOGS));
  }
  if (!localStorage.getItem('fr_notifications')) {
    localStorage.setItem('fr_notifications', JSON.stringify([]));
  }
};

// Database Access Functions
export const mockDb = {
  getUsers: (): User[] => {
    initializeDb();
    return JSON.parse(localStorage.getItem('fr_users') || '[]');
  },

  saveUsers: (users: User[]) => {
    localStorage.setItem('fr_users', JSON.stringify(users));
  },

  getCurrentUser: (): User | null => {
    const userJson = localStorage.getItem('fr_current_user');
    return userJson ? JSON.parse(userJson) : null;
  },

  setCurrentUser: (user: User | null) => {
    if (user) {
      localStorage.setItem('fr_current_user', JSON.stringify(user));
      // Add first login notification if none exist
      const notifs = mockDb.getNotifications(user.id);
      if (notifs.length === 0) {
        mockDb.addNotification(user.id, 'Welcome Back', `Logged in successfully as ${user.name} (${user.role}).`, 'success');
      }
    } else {
      localStorage.removeItem('fr_current_user');
    }
  },

  getDonations: (): Donation[] => {
    initializeDb();
    const donations: Donation[] = JSON.parse(localStorage.getItem('fr_donations') || '[]');
    // Auto-expire items whose expiry time is in the past and status is still Available
    let modified = false;
    const nowStr = new Date().toISOString();
    const checked = donations.map(d => {
      if (d.status === 'Available' && d.expiryTime < nowStr) {
        modified = true;
        return { ...d, status: 'Expired' as DonationStatus };
      }
      return d;
    });
    if (modified) {
      localStorage.setItem('fr_donations', JSON.stringify(checked));
      return checked;
    }
    return donations;
  },

  saveDonations: (donations: Donation[]) => {
    localStorage.setItem('fr_donations', JSON.stringify(donations));
  },

  getNotifications: (userId: string): Notification[] => {
    initializeDb();
    const all: Notification[] = JSON.parse(localStorage.getItem('fr_notifications') || '[]');
    return all.filter(n => n.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  addNotification: (userId: string, title: string, message: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    initializeDb();
    const all: Notification[] = JSON.parse(localStorage.getItem('fr_notifications') || '[]');
    const newNotif: Notification = {
      id: `not_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      userId,
      title,
      message,
      type,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    all.push(newNotif);
    localStorage.setItem('fr_notifications', JSON.stringify(all));

    // Handle Mock Email Simulation Trigger
    const settings = mockDb.getSettings();
    if (settings.emailNotificationsEnabled) {
      const user = mockDb.getUsers().find(u => u.id === userId);
      if (user) {
        console.log(`[EMAIL SEND SIMULATION - RESEND]
To: ${user.email} (${user.name})
Subject: FoodRescue: ${title}
Content: ${message}
--------------------------------------------------`);
      }
    }
    return newNotif;
  },

  markNotificationRead: (id: string) => {
    const all: Notification[] = JSON.parse(localStorage.getItem('fr_notifications') || '[]');
    const updated = all.map(n => n.id === id ? { ...n, isRead: true } : n);
    localStorage.setItem('fr_notifications', JSON.stringify(updated));
  },

  clearNotifications: (userId: string) => {
    const all: Notification[] = JSON.parse(localStorage.getItem('fr_notifications') || '[]');
    const filtered = all.filter(n => n.userId !== userId);
    localStorage.setItem('fr_notifications', JSON.stringify(filtered));
  },

  getAuditLogs: (): AuditLog[] => {
    initializeDb();
    return JSON.parse(localStorage.getItem('fr_logs') || '[]').sort((a: AuditLog, b: AuditLog) => b.timestamp.localeCompare(a.timestamp));
  },

  addAuditLog: (userId: string, userName: string, role: UserRole, action: string, details: string) => {
    initializeDb();
    const logs: AuditLog[] = JSON.parse(localStorage.getItem('fr_logs') || '[]');
    const newLog: AuditLog = {
      id: `log_${Date.now()}`,
      userId,
      userName,
      role,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    logs.push(newLog);
    localStorage.setItem('fr_logs', JSON.stringify(logs));
  },

  getSettings: (): SystemSettings => {
    initializeDb();
    return JSON.parse(localStorage.getItem('fr_settings') || JSON.stringify(DEFAULT_SETTINGS));
  },

  saveSettings: (settings: SystemSettings) => {
    localStorage.setItem('fr_settings', JSON.stringify(settings));
  },

  resetDatabase: () => {
    localStorage.removeItem('fr_users');
    localStorage.removeItem('fr_donations');
    localStorage.removeItem('fr_settings');
    localStorage.removeItem('fr_logs');
    localStorage.removeItem('fr_notifications');
    initializeDb();
  }
};
