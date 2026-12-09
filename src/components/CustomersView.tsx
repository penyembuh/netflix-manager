import React, { useMemo, useState } from 'react';
import {
  Copy,
  Edit2,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { CustomerSubscription, NetflixAccount } from '../types';
import {
  buildShareCredentialsText,
  buildWhatsAppReminderUrl,
  daysUntil,
  formatDateID,
  formatIDR,
  getExpiryState,
} from '../utils';

type FilterType = 'semua' | 'aktif' | 'segera' | 'expired';

interface CustomersViewProps {
  accounts: NetflixAccount[];
  customers: CustomerSubscription[];
  onAddCustomer: () => void;
  onEditCustomer: (customer: CustomerSubscription) => void;
  onDeleteCustomer: (id: string) => void;
  onExtendCustomer: (id: string, days?: number) => void;
  onCopy: (text: string, label: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  accounts,
  customers,
  onAddCustomer,
  onEditCustomer,
  onDeleteCustomer,
  onExtendCustomer,
  onCopy,
}) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterType>('semua');

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        const state = getExpiryState(c.expiryDate);
        if (filter === 'aktif' && state !== 'aktif') return false;
        if (filter === 'segera' && state !== 'segera') return false;
        if (filter === 'expired' && state !== 'expired') return false;

        if (!q) return true;
        const acc = accountMap.get(c.accountId);
        return (
          c.name.toLowerCase().includes(q) ||
          c.whatsapp.toLowerCase().includes(q) ||
          c.profileName.toLowerCase().includes(q) ||
          (acc?.label.toLowerCase().includes(q) ?? false) ||
          (acc?.email.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate));
  }, [customers, search, filter, accountMap]);

  return (
    <div>
      <div className="toolbar">
        <div className="search-box">
          <Search size={16} />
          <input
            className="search-input"
            placeholder="Cari nama, WhatsApp, profil, atau akun..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-pills">
          {(
            [
              ['semua', 'Semua'],
              ['aktif', 'Aktif'],
              ['segera', 'Segera Habis'],
              ['expired', 'Expired'],
            ] as [FilterType, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              className={`pill ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <p>Tidak ada data pelanggan yang cocok dengan filter.</p>
            {customers.length === 0 && (
              <button className="btn btn-primary" onClick={onAddCustomer}>
                <Plus size={16} />
                Tambah Pelanggan
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Pelanggan</th>
                  <th>Akun & Profil</th>
                  <th>Masa Aktif</th>
                  <th>Pembayaran</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const acc = accountMap.get(c.accountId);
                  const state = getExpiryState(c.expiryDate);
                  const diff = daysUntil(c.expiryDate);

                  return (
                    <tr key={c.id}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.name}</div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-muted)',
                          }}
                        >
                          {c.whatsapp || 'Tanpa WhatsApp'}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {acc?.label ?? 'Akun Dihapus'}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-muted)',
                          }}
                        >
                          Slot {c.profileSlot} ({c.profileName}) • PIN:{' '}
                          {c.profilePin || '-'}
                        </div>
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            state === 'aktif'
                              ? 'badge-green'
                              : state === 'segera'
                              ? 'badge-amber'
                              : 'badge-red'
                          }`}
                        >
                          {diff < 0
                            ? `Expired ${Math.abs(diff)} hr lalu`
                            : diff === 0
                            ? 'Habis hari ini'
                            : `${diff} hari lagi`}
                        </span>
                        <div
                          style={{
                            fontSize: 12,
                            color: 'var(--text-muted)',
                            marginTop: 4,
                          }}
                        >
                          {formatDateID(c.startDate)} →{' '}
                          {formatDateID(c.expiryDate)}
                        </div>
                      </td>

                      <td>
                        <div style={{ fontWeight: 600 }}>
                          {formatIDR(c.price)}
                        </div>
                      </td>

                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-icon btn-sm"
                            title="Salin Detail Login untuk Pembeli"
                            onClick={() =>
                              onCopy(
                                buildShareCredentialsText(c, acc),
                                'Detail login'
                              )
                            }
                          >
                            <Copy size={13} />
                          </button>

                          {c.whatsapp && (
                            <a
                              className="btn btn-icon btn-sm"
                              href={buildWhatsAppReminderUrl(c, acc)}
                              target="_blank"
                              rel="noreferrer"
                              title="Kirim Pengingat WhatsApp"
                            >
                              <MessageCircle size={13} />
                            </a>
                          )}

                          <button
                            className="btn btn-sm btn-success"
                            title="Perpanjang 30 Hari"
                            onClick={() => onExtendCustomer(c.id, 30)}
                          >
                            <RefreshCw size={12} />
                            +30h
                          </button>

                          <button
                            className="btn btn-icon btn-sm"
                            title="Edit Pelanggan"
                            onClick={() => onEditCustomer(c)}
                          >
                            <Edit2 size={13} />
                          </button>

                          <button
                            className="btn btn-icon btn-sm btn-danger"
                            title="Hapus Pelanggan"
                            onClick={() => onDeleteCustomer(c.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
