export type PlanType = 'Premium 4K' | 'Standard' | 'Basic' | 'Mobile';

export type AccountStatus = 'Aktif' | 'Hold / Bermasalah' | 'Nonaktif';

export interface NetflixAccount {
  id: string;
  label: string; // e.g., "Akun Utama #1"
  email: string;
  password: string;
  plan: PlanType;
  maxSlots: number; // default 5 for sharing
  renewalDate: string; // YYYY-MM-DD
  costPerMonth: number; // IDR
  status: AccountStatus;
  notes?: string;
  createdAt: string;
}

export interface CustomerSubscription {
  id: string;
  name: string;
  whatsapp: string;
  accountId: string;
  profileSlot: number; // 1..maxSlots
  profileName: string;
  profilePin: string;
  startDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  price: number; // IDR
  notes?: string;
  createdAt: string;
}

export interface AppData {
  accounts: NetflixAccount[];
  customers: CustomerSubscription[];
}

export type ExpiryState = 'aktif' | 'segera' | 'expired';
