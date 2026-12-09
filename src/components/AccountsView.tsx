import React, { useState } from 'react';
import {
  Copy,
  Edit2,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { CustomerSubscription, NetflixAccount } from '../types';
import {
  daysUntil,
  formatDateID,
  formatIDR,
  getExpiryState,
} from '../utils';

interface AccountsViewProps {
  accounts: NetflixAccount[];
  customers: CustomerSubscription[];
  onAddAccount: () => void;
  onEditAccount: (acc: NetflixAccount) => void;
  onDeleteAccount: (id: string) => void;
  onAssignSlot: (accountId: string, slot: number) => void;
  onEditCustomer: (customer: CustomerSubscription) => void;
  onCopy: (text: string, label: string) => void;
}

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  customers,
  onAddAccount,
  onEditAccount,
  onDeleteAccount,
  onAssignSlot,
  onEditCustomer,
  onCopy,
}) => {
  const [visiblePasswords, setVisiblePasswords] = useState<
    Record<string, boolean>
  >({});

  const togglePassword = (id: string) => {
    setVisiblePasswords((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (accounts.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <p>Belum ada akun utama Netflix yang terdaftar.</p>
          <button className="btn btn-primary" onClick={onAddAccount}>
            <Plus size={16} />
            Tambah Akun Pertama
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="accounts-grid">
      {accounts.map((acc) => {
        const accCustomers = customers.filter((c) => c.accountId === acc.id);
        const slotMap = new Map<number, CustomerSubscription>();
        accCustomers.forEach((c) => slotMap.set(c.profileSlot, c));
        const showPass = !!visiblePasswords[acc.id];
        const renewalDiff = daysUntil(acc.renewalDate);

        return (
          <div className="account-card" key={acc.id}>
            <div className="account-top">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong style={{ fontSize: 16 }}>{acc.label}</strong>
                  <span className="badge badge-blue">{acc.plan}</span>
                </div>
                <div
                  style={{
                    fontSize: 12,
                    color: 'var(--text-muted)',
                    marginTop: 4,
                  }}
                >
                  Tagihan: {formatDateID(acc.renewalDate)} (
                  {renewalDiff < 0
                    ? `lewat ${Math.abs(renewalDiff)} hr`
                    : `${renewalDiff} hr lagi`}
                  ) • {formatIDR(acc.costPerMonth)}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
                <button
                  className="btn btn-icon"
                  title="Edit Akun"
                  onClick={() => onEditAccount(acc)}
                >
                  <Edit2 size={14} />
                </button>
                <button
                  className="btn btn-icon btn-danger"
                  title="Hapus Akun"
                  onClick={() => onDeleteAccount(acc.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="cred-box">
              <div className="cred-row">
                <span className="cred-label">Email</span>
                <span className="cred-value">
                  {acc.email}
                  <button
                    className="btn btn-icon btn-sm"
                    title="Salin Email"
                    onClick={() => onCopy(acc.email, 'Email akun')}
                  >
                    <Copy size={12} />
                  </button>
                </span>
              </div>
              <div className="cred-row">
                <span className="cred-label">Password</span>
                <span className="cred-value">
                  {showPass ? acc.password : '••••••••••••'}
                  <button
                    className="btn btn-icon btn-sm"
                    title={showPass ? 'Sembunyikan' : 'Lihat Password'}
                    onClick={() => togglePassword(acc.id)}
                  >
                    {showPass ? <EyeOff size={12} /> : <Eye size={12} />}
                  </button>
                  <button
                    className="btn btn-icon btn-sm"
                    title="Salin Password"
                    onClick={() => onCopy(acc.password, 'Password akun')}
                  >
                    <Copy size={12} />
                  </button>
                </span>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  marginBottom: 8,
                  fontWeight: 600,
                }}
              >
                <span>Slot Profil ({accCustomers.length}/{acc.maxSlots} Terisi)</span>
                <span>Klik slot kosong untuk isi</span>
              </div>

              <div className="slots-list">
                {Array.from({ length: acc.maxSlots }, (_, idx) => idx + 1).map(
                  (slotNum) => {
                    const occupant = slotMap.get(slotNum);
                    if (!occupant) {
                      return (
                        <div
                          key={slotNum}
                          className="slot-row empty"
                          onClick={() => onAssignSlot(acc.id, slotNum)}
                        >
                          <span
                            style={{
                              color: 'var(--text-muted)',
                              fontSize: 12.5,
                            }}
                          >
                            Slot {slotNum} — Kosong
                          </span>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 4,
                              fontSize: 12,
                              color: 'var(--red)',
                              fontWeight: 600,
                            }}
                          >
                            <UserPlus size={13} />
                            Isi Slot
                          </span>
                        </div>
                      );
                    }

                    const state = getExpiryState(occupant.expiryDate);
                    return (
                      <div
                        key={slotNum}
                        className="slot-row"
                        style={{ cursor: 'pointer' }}
                        onClick={() => onEditCustomer(occupant)}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13 }}>
                            Slot {slotNum}: {occupant.name}{' '}
                            <span
                              style={{
                                fontWeight: 400,
                                color: 'var(--text-muted)',
                              }}
                            >
                              (PIN: {occupant.profilePin || '-'})
                            </span>
                          </div>
                          <div
                            style={{
                              fontSize: 11.5,
                              color: 'var(--text-muted)',
                            }}
                          >
                            Exp: {formatDateID(occupant.expiryDate)}
                          </div>
                        </div>
                        <span
                          className={`badge ${
                            state === 'aktif'
                              ? 'badge-green'
                              : state === 'segera'
                              ? 'badge-amber'
                              : 'badge-red'
                          }`}
                        >
                          {state === 'aktif'
                            ? 'Aktif'
                            : state === 'segera'
                            ? 'Segera'
                            : 'Expired'}
                        </span>
                      </div>
                    );
                  }
                )}
              </div>
            </div>

            {acc.notes && (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Catatan: {acc.notes}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
