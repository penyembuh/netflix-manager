import { createSeedData } from './data/seed';
import { AppData } from './types';

const STORAGE_KEY = 'netman_app_data_v1';

export function loadAppData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedData();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (Array.isArray(parsed.accounts) && Array.isArray(parsed.customers)) {
      return {
        accounts: parsed.accounts,
        customers: parsed.customers,
      };
    }
  } catch {
    // Fallback to seed data if storage is corrupted
  }
  const seed = createSeedData();
  saveAppData(seed);
  return seed;
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors silently
  }
}

export function exportAppDataJSON(data: AppData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `netman-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportCustomersCSV(data: AppData): void {
  const accountMap = new Map(data.accounts.map((a) => [a.id, a]));
  const headers = [
    'Nama Pelanggan',
    'WhatsApp',
    'Akun Utama',
    'Email Akun',
    'Slot Profil',
    'Nama Profil',
    'PIN',
    'Tanggal Mulai',
    'Tanggal Expired',
    'Harga',
    'Catatan',
  ];
  const escapeCSV = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const rows = data.customers.map((c) => {
    const acc = accountMap.get(c.accountId);
    return [
      c.name,
      c.whatsapp,
      acc?.label ?? '-',
      acc?.email ?? '-',
      c.profileSlot,
      c.profileName,
      c.profilePin,
      c.startDate,
      c.expiryDate,
      c.price,
      c.notes ?? '',
    ]
      .map(escapeCSV)
      .join(',');
  });
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `netman-pelanggan-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
