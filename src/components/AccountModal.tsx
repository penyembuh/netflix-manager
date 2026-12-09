import React, { useState } from 'react';
import { X } from 'lucide-react';
import { AccountStatus, NetflixAccount, PlanType } from '../types';
import { addDaysISO, generateId, todayISO } from '../utils';

interface AccountModalProps {
  initial?: NetflixAccount | null;
  onClose: () => void;
  onSave: (account: NetflixAccount) => void;
}

export const AccountModal: React.FC<AccountModalProps> = ({
  initial,
  onClose,
  onSave,
}) => {
  const [label, setLabel] = useState(initial?.label ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [password, setPassword] = useState(initial?.password ?? '');
  const [plan, setPlan] = useState<PlanType>(initial?.plan ?? 'Premium 4K');
  const [maxSlots, setMaxSlots] = useState(initial?.maxSlots ?? 5);
  const [renewalDate, setRenewalDate] = useState(
    initial?.renewalDate ?? addDaysISO(todayISO(), 30)
  );
  const [costPerMonth, setCostPerMonth] = useState(
    initial?.costPerMonth ?? 186000
  );
  const [status, setStatus] = useState<AccountStatus>(
    initial?.status ?? 'Aktif'
  );
  const [notes, setNotes] = useState(initial?.notes ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !email.trim() || !password.trim()) return;

    onSave({
      id: initial?.id ?? generateId('acc'),
      label: label.trim(),
      email: email.trim(),
      password: password.trim(),
      plan,
      maxSlots: Math.max(1, Math.min(10, Number(maxSlots) || 5)),
      renewalDate,
      costPerMonth: Number(costPerMonth) || 0,
      status,
      notes: notes.trim() || undefined,
      createdAt: initial?.createdAt ?? todayISO(),
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{initial ? 'Edit Akun Netflix' : 'Tambah Akun Netflix Baru'}</h3>
          <button className="btn btn-icon" onClick={onClose} type="button">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-grid">
              <div className="form-group">
                <label>Label / Nama Akun *</label>
                <input
                  className="input"
                  placeholder="Contoh: Netflix UHD #04"
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Tipe Paket</label>
                <select
                  className="select"
                  value={plan}
                  onChange={(e) => setPlan(e.target.value as PlanType)}
                >
                  <option value="Premium 4K">Premium 4K</option>
                  <option value="Standard">Standard</option>
                  <option value="Basic">Basic</option>
                  <option value="Mobile">Mobile</option>
                </select>
              </div>

              <div className="form-group">
                <label>Email Akun *</label>
                <input
                  className="input"
                  type="email"
                  placeholder="email@domain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password Akun *</label>
                <input
                  className="input"
                  placeholder="Password login Netflix"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Jumlah Slot Profil</label>
                <input
                  className="input"
                  type="number"
                  min={1}
                  max={10}
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(Number(e.target.value))}
                />
              </div>

              <div className="form-group">
                <label>Biaya Modal / Bulan (Rp)</label>
                <input
                  className="input"
                  type="number"
                  min={0}
                  step={1000}
                  value={costPerMonth}
                  onChange={(e) => setCostPerMonth(Number(e.target.value))}
                />
              </div>

              <div className="form-group">
                <label>Tanggal Tagihan Akun</label>
                <input
                  className="input"
                  type="date"
                  value={renewalDate}
                  onChange={(e) => setRenewalDate(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label>Status Akun</label>
                <select
                  className="select"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as AccountStatus)}
                >
                  <option value="Aktif">Aktif</option>
                  <option value="Hold / Bermasalah">Hold / Bermasalah</option>
                  <option value="Nonaktif">Nonaktif</option>
                </select>
              </div>

              <div className="form-group full">
                <label>Catatan</label>
                <textarea
                  className="textarea"
                  placeholder="Metode bayar, info khusus, dll..."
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
            <button type="submit" className="btn btn-primary">
              {initial ? 'Simpan Perubahan' : 'Tambah Akun'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
