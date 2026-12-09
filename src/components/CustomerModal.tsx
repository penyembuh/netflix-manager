import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  CustomerSubscription,
  NetflixAccount,
} from '../types';
import { addDaysISO, generateId, todayISO } from '../utils';

interface CustomerModalProps {
  accounts: NetflixAccount[];
  customers: CustomerSubscription[];
  initial?: CustomerSubscription | null;
  presetAccountId?: string;
  presetSlot?: number;
  onClose: () => void;
  onSave: (customer: CustomerSubscription) => void;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  accounts,
  customers,
  initial,
  presetAccountId,
  presetSlot,
  onClose,
  onSave,
}) => {
  const defaultAccountId =
    initial?.accountId ?? presetAccountId ?? accounts[0]?.id ?? '';

  const [name, setName] = useState(initial?.name ?? '');
  const [whatsapp, setWhatsapp] = useState(initial?.whatsapp ?? '');
  const [accountId, setAccountId] = useState(defaultAccountId);
  const [profileSlot, setProfileSlot] = useState(
    initial?.profileSlot ?? presetSlot ?? 1
  );
  const [profileName, setProfileName] = useState(initial?.profileName ?? '');
  const [profilePin, setProfilePin] = useState(initial?.profilePin ?? '1234');
  const [startDate, setStartDate] = useState(initial?.startDate ?? todayISO());
  const [expiryDate, setExpiryDate] = useState(
    initial?.expiryDate ?? addDaysISO(todayISO(), 30)
  );
  const [price, setPrice] = useState(initial?.price ?? 42000);
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const selectedAccount = accounts.find((a) => a.id === accountId);

  const occupiedSlots = useMemo(() => {
    const map = new Map<number, CustomerSubscription>();
    customers.forEach((c) => {
      if (c.accountId === accountId && c.id !== initial?.id) {
        map.set(c.profileSlot, c);
      }
    });
    return map;
  }, [customers, accountId, initial?.id]);

  const slotOptions = useMemo(() => {
    const count = selectedAccount?.maxSlots ?? 5;
    return Array.from({ length: count }, (_, idx) => idx + 1);
  }, [selectedAccount]);

  const handleAccountChange = (newAccId: string) => {
    setAccountId(newAccId);
    const acc = accounts.find((a) => a.id === newAccId);
    const max = acc?.maxSlots ?? 5;
    const used = new Set(
      customers
        .filter((c) => c.accountId === newAccId && c.id !== initial?.id)
        .map((c) => c.profileSlot)
    );
    for (let s = 1; s <= max; s++) {
      if (!used.has(s)) {
        setProfileSlot(s);
        return;
      }
    }
    setProfileSlot(1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !accountId) return;

    onSave({
      id: initial?.id ?? generateId('cust'),
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      accountId,
      profileSlot: Number(profileSlot) || 1,
      profileName: profileName.trim() || name.trim().split(' ')[0],
      profilePin: profilePin.trim(),
      startDate,
      expiryDate,
      price: Number(price) || 0,
      notes: notes.trim() || undefined,
      createdAt: initial?.createdAt ?? todayISO(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {initial ? 'Edit Langganan Pelanggan' : 'Tambah Pelanggan Baru'}
          </h3>
          <button className="btn btn-icon" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Nama Pelanggan *</label>
                <input
                  className="input"
                  placeholder="Contoh: Andi Wijaya"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Nomor WhatsApp</label>
                <input
                  className="input"
                  placeholder="0812xxxxxxxx"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Akun Netflix Utama *</label>
                <select
                  className="select"
                  value={accountId}
                  onChange={(e) => handleAccountChange(e.target.value)}
                  required
                >
                  {accounts.length === 0 && (
                    <option value="">Belum ada akun</option>
                  )}
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label} ({acc.plan})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Slot Profil</label>
                <select
                  className="select"
                  value={profileSlot}
                  onChange={(e) => setProfileSlot(Number(e.target.value))}
                >
                  {slotOptions.map((slot) => {
                    const occupant = occupiedSlots.get(slot);
                    return (
                      <option key={slot} value={slot}>
                        Slot {slot}
                        {occupant ? ` (Terisi: ${occupant.name})` : ' (Kosong)'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="form-group">
                <label>Nama Profil di Netflix</label>
                <input
                  className="input"
                  placeholder="Otomatis dari nama depan"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>PIN Profil (4 digit)</label>
                <input
                  className="input"
                  maxLength={6}
                  placeholder="1234"
                  value={profilePin}
                  onChange={(e) => setProfilePin(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Tanggal Mulai</label>
                <input
                  className="input"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Tanggal Expired</label>
                <input
                  className="input"
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Harga Langganan (Rp)</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step={1000}
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />
              </div>

              <div className="form-group full">
                <label>Catatan</label>
                <textarea
                  className="textarea"
                  placeholder="Catatan tambahan (opsional)..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn" onClick={onClose}>
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={accounts.length === 0}
            >
              {initial ? 'Simpan Perubahan' : 'Tambah Pelanggan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
