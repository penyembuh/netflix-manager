import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Copy,
  CreditCard,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Tv,
  Users,
  Wallet,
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

interface DashboardViewProps {
  accounts: NetflixAccount[];
  customers: CustomerSubscription[];
  onExtendCustomer: (id: string, days?: number) => void;
  onAssignSlot: (accountId: string, slot: number) => void;
  onEditCustomer: (customer: CustomerSubscription) => void;
  onCopy: (text: string, label: string) => void;
  onGoToAccounts: () => void;
  onGoToCustomers: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  accounts,
  customers,
  onExtendCustomer,
  onAssignSlot,
  onEditCustomer,
  onCopy,
  onGoToAccounts,
  onGoToCustomers,
}) => {
  const [search, setSearch] = useState('');
  const accountMap = new Map(accounts.map((a) => [a.id, a]));

  const totalSlots = accounts.reduce((sum, a) => sum + a.maxSlots, 0);
  const usedSlots = customers.length;
  const activeAccounts = accounts.filter((a) => a.status === 'Aktif').length;

  const activeCustomers = customers.filter(
    (c) => getExpiryState(c.expiryDate) === 'aktif'
  ).length;
  const soonCustomers = customers.filter(
    (c) => getExpiryState(c.expiryDate) === 'segera'
  );
  const expiredCustomers = customers.filter(
    (c) => getExpiryState(c.expiryDate) === 'expired'
  );

  const totalRevenue = customers.reduce((sum, c) => sum + c.price, 0);
  const totalCost = accounts.reduce((sum, a) => sum + a.costPerMonth, 0);
  const estProfit = totalRevenue - totalCost;

  const urgentCustomers = [...expiredCustomers, ...soonCustomers].sort(
    (a, b) => daysUntil(a.expiryDate) - daysUntil(b.expiryDate)
  );

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter((acc) => {
      if (
        acc.label.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q)
      ) {
        return true;
      }
      return customers.some(
        (c) =>
          c.accountId === acc.id &&
          (c.name.toLowerCase().includes(q) ||
            c.profileName.toLowerCase().includes(q) ||
            c.whatsapp.toLowerCase().includes(q))
      );
    });
  }, [accounts, customers, search]);

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <span>Akun & Slot Terisi</span>
            <div
              className="stat-icon"
              style={{ background: 'var(--red-soft)', color: 'var(--red)' }}
            >
              <Tv size={18} />
            </div>
          </div>
          <div className="stat-value">
            {usedSlots} / {totalSlots}
          </div>
          <div className="stat-meta">
            {activeAccounts} dari {accounts.length} akun aktif
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span>Pelanggan Aktif</span>
            <div
              className="stat-icon"
              style={{ background: 'var(--green-soft)', color: 'var(--green)' }}
            >
              <Users size={18} />
            </div>
          </div>
          <div className="stat-value">{activeCustomers}</div>
          <div className="stat-meta">
            {soonCustomers.length} segera habis • {expiredCustomers.length}{' '}
            expired
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span>Total Omzet</span>
            <div
              className="stat-icon"
              style={{ background: 'var(--blue-soft)', color: '#60a5fa' }}
            >
              <Wallet size={18} />
            </div>
          </div>
          <div className="stat-value">{formatIDR(totalRevenue)}</div>
          <div className="stat-meta">
            Dari {customers.length} pelanggan terdaftar
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <span>Estimasi Profit Bersih</span>
            <div
              className="stat-icon"
              style={{
                background:
                  estProfit >= 0 ? 'var(--green-soft)' : 'var(--danger-soft)',
                color: estProfit >= 0 ? 'var(--green)' : 'var(--danger)',
              }}
            >
              <CreditCard size={18} />
            </div>
          </div>
          <div className="stat-value">{formatIDR(estProfit)}</div>
          <div className="stat-meta">Modal akun: {formatIDR(totalCost)}/bln</div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Tv size={17} color="#e50914" />
              Akun & Daftar Anggota
            </h3>
            <button className="btn btn-sm" onClick={onGoToAccounts}>
              Kelola Akun
            </button>
          </div>
          <div
            className="card-body"
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            {accounts.length > 0 && (
              <div className="search-box" style={{ maxWidth: '100%' }}>
                <Search size={15} />
                <input
                  className="search-input"
                  placeholder="Cari akun, email, atau nama anggota..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            )}

            {accounts.length === 0 ? (
              <div style={{ color: 'var(--text-muted)' }}>
                Belum ada akun Netflix ditambahkan.
              </div>
            ) : filteredAccounts.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                Tidak ada akun atau anggota yang cocok dengan "{search}".
              </div>
            ) : (
              filteredAccounts.map((acc) => {
                const members = customers.filter((c) => c.accountId === acc.id);
                const slotMap = new Map<number, CustomerSubscription>();
                members.forEach((m) => slotMap.set(m.profileSlot, m));
                const pct = Math.min(
                  100,
                  Math.round((members.length / acc.maxSlots) * 100)
                );
                const renewalDiff = daysUntil(acc.renewalDate);
                const renewalWarning =
                  acc.status === 'Aktif' && renewalDiff <= 3;

                return (
                  <div
                    key={acc.id}
                    style={{
                      padding: 14,
                      borderRadius: 10,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        marginBottom: 6,
                      }}
                    >
                      <strong style={{ fontSize: 15 }}>{acc.label}</strong>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {renewalWarning && (
                          <span
                            className={`badge ${
                              renewalDiff < 0 ? 'badge-red' : 'badge-amber'
                            }`}
                          >
                            {renewalDiff < 0
                              ? `Tagihan lewat ${Math.abs(renewalDiff)} hr`
                              : renewalDiff === 0
                              ? 'Tagihan hari ini'
                              : `Tagihan H-${renewalDiff}`}
                          </span>
                        )}
                        <span
                          className={`badge ${
                            acc.status === 'Aktif'
                              ? 'badge-green'
                              : acc.status === 'Hold / Bermasalah'
                              ? 'badge-amber'
                              : 'badge-red'
                          }`}
                        >
                          {acc.status}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 12,
                        color: 'var(--text-muted)',
                        marginBottom: 8,
                        flexWrap: 'wrap',
                        gap: 4,
                      }}
                    >
                      <span>
                        {acc.plan} • Tagihan: {formatDateID(acc.renewalDate)}
                      </span>
                      <span>
                        {members.length}/{acc.maxSlots} slot terisi
                      </span>
                    </div>

                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        background: 'var(--border)',
                        overflow: 'hidden',
                        marginBottom: 12,
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: '100%',
                          background:
                            pct >= 100 ? 'var(--green)' : 'var(--red)',
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      {Array.from(
                        { length: acc.maxSlots },
                        (_, idx) => idx + 1
                      ).map((slotNum) => {
                        const c = slotMap.get(slotNum);
                        if (!c) {
                          return (
                            <div
                              key={slotNum}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: 10,
                                padding: '8px 11px',
                                borderRadius: 8,
                                border: '1px dashed var(--border)',
                                background: 'rgba(255,255,255,0.015)',
                              }}
                            >
                              <span
                                style={{
                                  fontSize: 12.5,
                                  color: 'var(--text-muted)',
                                }}
                              >
                                Slot {slotNum} • Kosong
                              </span>
                              <button
                                className="btn btn-sm"
                                onClick={() => onAssignSlot(acc.id, slotNum)}
                              >
                                <Plus size={12} />
                                Isi Slot
                              </button>
                            </div>
                          );
                        }

                        const state = getExpiryState(c.expiryDate);
                        const diff = daysUntil(c.expiryDate);
                        const badgeClass =
                          state === 'aktif'
                            ? 'badge-green'
                            : state === 'segera'
                            ? 'badge-amber'
                            : 'badge-red';
                        const statusLabel =
                          diff < 0
                            ? `Expired ${Math.abs(diff)} hr lalu`
                            : diff === 0
                            ? 'Habis hari ini'
                            : state === 'segera'
                            ? `Sisa ${diff} hari`
                            : `Aktif (${diff} hr)`;

                        return (
                          <div
                            key={c.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: 10,
                              padding: '9px 11px',
                              borderRadius: 8,
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border)',
                            }}
                          >
                            <div
                              style={{ minWidth: 140, cursor: 'pointer' }}
                              title="Klik untuk edit anggota"
                              onClick={() => onEditCustomer(c)}
                            >
                              <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                                Slot {slotNum} • {c.name}
                              </div>
                              <div
                                style={{
                                  fontSize: 12,
                                  color: 'var(--text-muted)',
                                }}
                              >
                                Profil: {c.profileName} • Exp{' '}
                                {formatDateID(c.expiryDate)}
                              </div>
                            </div>

                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flexWrap: 'wrap',
                              }}
                            >
                              <span className={`badge ${badgeClass}`}>
                                {statusLabel}
                              </span>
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
                                <Copy size={12} />
                              </button>
                              <button
                                className="btn btn-sm btn-success"
                                title="Perpanjang 30 hari"
                                onClick={() => onExtendCustomer(c.id, 30)}
                              >
                                <RefreshCw size={12} />
                                +30 Hari
                              </button>
                              {c.whatsapp && (
                                <a
                                  className="btn btn-sm"
                                  href={buildWhatsAppReminderUrl(c, acc)}
                                  target="_blank"
                                  rel="noreferrer"
                                  title="Kirim Pengingat WhatsApp"
                                >
                                  <MessageCircle size={12} />
                                  WA
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <AlertTriangle size={17} color="#f59e0b" />
              Perlu Tindakan (Segera Habis & Expired)
            </h3>
            <button className="btn btn-sm" onClick={onGoToCustomers}>
              Semua Pelanggan
            </button>
          </div>
          {urgentCustomers.length === 0 ? (
            <div className="empty-state">
              Semua langganan pelanggan masih aman dan aktif!
            </div>
          ) : (
            <div
              className="card-body"
              style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
            >
              {urgentCustomers.map((c) => {
                const acc = accountMap.get(c.accountId);
                const diff = daysUntil(c.expiryDate);
                const isExpired = diff < 0;
                return (
                  <div
                    key={c.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{c.name}</div>
                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--text-muted)',
                        }}
                      >
                        {acc?.label ?? '-'} • Slot {c.profileSlot} (
                        {c.profileName})
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          marginTop: 5,
                        }}
                      >
                        <span
                          className={`badge ${
                            isExpired ? 'badge-red' : 'badge-amber'
                          }`}
                        >
                          {isExpired
                            ? `Expired ${Math.abs(diff)} hari lalu`
                            : diff === 0
                            ? 'Habis hari ini'
                            : `Sisa ${diff} hari`}
                        </span>
                        <span
                          style={{
                            fontSize: 11.5,
                            color: 'var(--text-muted)',
                          }}
                        >
                          {formatDateID(c.expiryDate)}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        className="btn btn-sm btn-success"
                        title="Perpanjang 30 hari"
                        onClick={() => onExtendCustomer(c.id, 30)}
                      >
                        <RefreshCw size={13} />
                        +30 Hari
                      </button>
                      {c.whatsapp && (
                        <a
                          className="btn btn-sm"
                          href={buildWhatsAppReminderUrl(c, acc)}
                          target="_blank"
                          rel="noreferrer"
                          title="Kirim Pengingat WhatsApp"
                        >
                          <MessageCircle size={13} />
                          WA
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
