export type UserRole = 'Admin' | 'Donor' | 'NGO';
export type UserStatus = 'pending' | 'approved' | 'rejected';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  status: UserStatus;
  organizationName: string;
  phone: string;
  address: string;
  joinedAt: string;
  avatarUrl?: string;
  rating?: number;
  latitude?: number;
  longitude?: number;
}

export type DonationStatus = 'Available' | 'Claimed' | 'Collected' | 'Delivered' | 'Expired' | 'Cancelled' | 'Rejected';

export interface Donation {
  id: string;
  donorId: string;
  donorName: string;
  donorOrganization: string;
  foodName: string;
  category: 'Cooked Meal' | 'Bakery' | 'Dry Groceries' | 'Fresh Produce' | 'Dairy' | 'Other';
  quantity: number;
  quantityUnit: string;
  estimatedMeals: number;
  description: string;
  prepDate: string;
  expiryTime: string; // ISO string or DateTime string
  pickupAddress: string;
  contactName: string;
  contactPhone: string;
  photoUrl?: string;
  status: DonationStatus;
  latitude: number;
  longitude: number;
  createdAt: string;
  ngoClaim?: NGOClaim;
}

export interface NGOClaim {
  id: string;
  donationId: string;
  ngoId: string;
  ngoName: string;
  claimedAt: string;
  collectedAt?: string;
  deliveredAt?: string;
  status: 'Claimed' | 'Collected' | 'Delivered' | 'Cancelled';
  notes?: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
  link?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  role: UserRole;
  action: string;
  details: string;
  timestamp: string;
}

export interface SystemSettings {
  resendApiKey: string;
  approvalRequired: boolean;
  emailNotificationsEnabled: boolean;
  maxDistanceKm: number;
}
