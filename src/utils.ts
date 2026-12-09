import { CustomerSubscription, ExpiryState, NetflixAccount } from './types';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function todayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysISO(dateISO: string, days: number): string {
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function daysUntil(dateISO: string): number {
  const [y, m, d] = dateISO.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function getExpiryState(expiryDate: string, warnDays = 3): ExpiryState {
  const diff = daysUntil(expiryDate);
  if (diff < 0) return 'expired';
  if (diff <= warnDays) return 'segera';
  return 'aktif';
}

export function formatDateID(dateISO: string): string {
  if (!dateISO) return '-';
  const [y, m, d] = dateISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function normalizeWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function buildWhatsAppReminderUrl(
  customer: CustomerSubscription,
  account?: NetflixAccount
): string {
  const phone = normalizeWhatsApp(customer.whatsapp);
  const diff = daysUntil(customer.expiryDate);
  const statusLine =
    diff < 0
      ? `sudah habis masa aktifnya pada *${formatDateID(customer.expiryDate)}* (${Math.abs(diff)} hari lalu).`
      : diff === 0
      ? `berakhir *hari ini* (${formatDateID(customer.expiryDate)}).`
      : `akan berakhir dalam *${diff} hari* (${formatDateID(customer.expiryDate)}).`;

  const msg = [
    `Halo kak *${customer.name}* 👋`,
    `Mengingatkan untuk langganan Netflix Sharing Anda:`,
    `• Akun: ${account?.label ?? 'Netflix'} (${customer.profileName})`,
    `• Masa aktif ${statusLine}`,
    `• Biaya perpanjangan: ${formatIDR(customer.price)}`,
    ``,
    `Jika ingin lanjut perpanjang 1 bulan, silakan konfirmasi ya kak. Terima kasih! 🎬`,
  ].join('\n');

  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export function buildShareCredentialsText(
  customer: CustomerSubscription,
  account?: NetflixAccount
): string {
  return [
    `🎬 *Detail Akun Netflix*`,
    `Nama: ${customer.name}`,
    `Email: ${account?.email ?? '-'}`,
    `Password: ${account?.password ?? '-'}`,
    `Profil: Slot ${customer.profileSlot} (${customer.profileName})`,
    `PIN Profil: ${customer.profilePin || 'Tidak ada'}`,
    `Masa Aktif: ${formatDateID(customer.startDate)} s/d ${formatDateID(customer.expiryDate)}`,
    ``,
    `⚠️ Mohon tidak mengubah email, password, atau profil milik orang lain.`,
  ].join('\n');
}
