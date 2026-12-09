import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  Plus,
  RotateCcw,
  Tv,
  Upload,
  Users,
} from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AccountsView } from './components/AccountsView';
import { CustomerModal } from './components/CustomerModal';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { createSeedData } from './data/seed';
import {
  exportAppDataJSON,
  exportCustomersCSV,
  loadAppData,
  saveAppData,
} from './storage';
import { AppData, CustomerSubscription, NetflixAccount } from './types';
import { addDaysISO, todayISO } from './utils';

type Tab = 'dashboard' | 'accounts' | 'customers';

export function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [tab, setTab] = useState<Tab>('dashboard');
  const [toast, setToast] = useState<string | null>(null);

  // Modals
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<NetflixAccount | null>(
    null
  );

  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] =
    useState<CustomerSubscription | null>(null);
  const [presetAccountId, setPresetAccountId] = useState<string | undefined>();
  const [presetSlot, setPresetSlot] = useState<number | undefined>();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`${label} berhasil disalin!`);
    } catch {
      showToast('Gagal menyalin ke clipboard.');
    }
  };

  // Account Handlers
  const handleSaveAccount = (account: NetflixAccount) => {
    setData((prev) => {
      const exists = prev.accounts.some((a) => a.id === account.id);
      const accounts = exists
        ? prev.accounts.map((a) => (a.id === account.id ? account : a))
        : [account, ...prev.accounts];
      return { ...prev, accounts };
    });
    setAccountModalOpen(false);
    setEditingAccount(null);
    showToast(
      editingAccount
        ? 'Akun Netflix diperbarui.'
        : 'Akun Netflix baru ditambahkan.'
    );
  };

  const handleDeleteAccount = (id: string) => {
    const acc = data.accounts.find((a) => a.id === id);
    const linked = data.customers.filter((c) => c.accountId === id).length;
    const msg =
      linked > 0
        ? `Hapus akun "${acc?.label}"? ${linked} pelanggan di akun ini juga akan ikut terhapus.`
        : `Hapus akun "${acc?.label}"?`;
    if (!window.confirm(msg)) return;

    setData((prev) => ({
      accounts: prev.accounts.filter((a) => a.id !== id),
      customers: prev.customers.filter((c) => c.accountId !== id),
    }));
    showToast('Akun dihapus.');
  };

  // Customer Handlers
  const handleSaveCustomer = (customer: CustomerSubscription) => {
    setData((prev) => {
      const exists = prev.customers.some((c) => c.id === customer.id);
      const customers = exists
        ? prev.customers.map((c) => (c.id === customer.id ? customer : c))
        : [customer, ...prev.customers];
      return { ...prev, customers };
    });
    setCustomerModalOpen(false);
    setEditingCustomer(null);
    setPresetAccountId(undefined);
    setPresetSlot(undefined);
    showToast(
      editingCustomer
        ? 'Data pelanggan diperbarui.'
        : 'Pelanggan baru ditambahkan.'
    );
  };

  const handleDeleteCustomer = (id: string) => {
    const cust = data.customers.find((c) => c.id === id);
    if (!window.confirm(`Hapus pelanggan "${cust?.name}"?`)) return;
    setData((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
    showToast('Pelanggan dihapus.');
  };

  const handleExtendCustomer = (id: string, days = 30) => {
    setData((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => {
        if (c.id !== id) return c;
        const baseDate =
          c.expiryDate < todayISO() ? todayISO() : c.expiryDate;
        return {
          ...c,
          expiryDate: addDaysISO(baseDate, days),
        };
      }),
    }));
    showToast(`Masa aktif diperpanjang +${days} hari.`);
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppData>;
        if (Array.isArray(parsed.accounts) && Array.isArray(parsed.customers)) {
          setData({ accounts: parsed.accounts, customers: parsed.customers });
          showToast('Data backup berhasil diimpor!');
        } else {
          showToast('Format file JSON tidak valid.');
        }
      } catch {
        showToast('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    if (
      !window.confirm(
        'Muat ulang data contoh (demo)? Data Anda saat ini akan diganti.'
      )
    )
      return;
    setData(createSeedData());
    showToast('Data contoh dimuat ulang.');
  };

  const openAddCustomer = (accId?: string, slot?: number) => {
    setEditingCustomer(null);
    setPresetAccountId(accId);
    setPresetSlot(slot);
    setCustomerModalOpen(true);
  };

  const pageMeta: Record<Tab, { title: string; subtitle: string }> = {
    dashboard: {
      title: 'Dashboard Ringkasan',
      subtitle:
        'Pantau slot akun, pelanggan yang segera expired, dan estimasi profit.',
    },
    accounts: {
      title: 'Akun Utama Netflix',
      subtitle:
        'Kelola email, password, tagihan akun utama, dan slot profil sharing.',
    },
    customers: {
      title: 'Daftar Pelanggan',
      subtitle:
        'Cari pelanggan, salin detail login, kirim pengingat WA, dan perpanjang masa aktif.',
    },
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">N</div>
          <div>
            <div className="brand-title">NetMan</div>
            <div className="brand-sub">Netflix Sharing Manager</div>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setTab('dashboard')}
          >
            <span className="nav-item-left">
              <LayoutDashboard size={17} />
              Dashboard
            </span>
          </button>

          <button
            className={`nav-item ${tab === 'accounts' ? 'active' : ''}`}
            onClick={() => setTab('accounts')}
          >
            <span className="nav-item-left">
              <Tv size={17} />
              Akun Utama
            </span>
            <span className="nav-badge">{data.accounts.length}</span>
          </button>

          <button
            className={`nav-item ${tab === 'customers' ? 'active' : ''}`}
            onClick={() => setTab('customers')}
          >
            <span className="nav-item-left">
              <Users size={17} />
              Pelanggan
            </span>
            <span className="nav-badge">{data.customers.length}</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <strong>Backup & Data Lokal</strong>
          <div style={{ marginBottom: 10 }}>
            Data tersimpan otomatis di browser Anda.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              className="btn btn-sm"
              onClick={() => exportAppDataJSON(data)}
            >
              <Download size={13} />
              Export JSON
            </button>
            <button
              className="btn btn-sm"
              onClick={() => exportCustomersCSV(data)}
            >
              <FileSpreadsheet size={13} />
              Export CSV Pelanggan
            </button>
            <button
              className="btn btn-sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload size={13} />
              Import JSON
            </button>
            <button className="btn btn-sm" onClick={handleResetDemo}>
              <RotateCcw size={13} />
              Reset Data Demo
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleImportJSON}
            />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1 className="page-title">{pageMeta[tab].title}</h1>
            <p className="page-subtitle">{pageMeta[tab].subtitle}</p>
          </div>

          <div className="topbar-actions">
            <button
              className="btn"
              onClick={() => {
                setEditingAccount(null);
                setAccountModalOpen(true);
              }}
            >
              <Plus size={15} />
              Tambah Akun
            </button>
            <button
              className="btn btn-primary"
              onClick={() => openAddCustomer()}
            >
              <Plus size={15} />
              Tambah Pelanggan
            </button>
          </div>
        </header>

        {tab === 'dashboard' && (
          <DashboardView
            accounts={data.accounts}
            customers={data.customers}
            onExtendCustomer={handleExtendCustomer}
            onAssignSlot={(accId, slot) => openAddCustomer(accId, slot)}
            onEditCustomer={(cust) => {
              setEditingCustomer(cust);
              setCustomerModalOpen(true);
            }}
            onCopy={handleCopy}
            onGoToAccounts={() => setTab('accounts')}
            onGoToCustomers={() => setTab('customers')}
          />
        )}

        {tab === 'accounts' && (
          <AccountsView
            accounts={data.accounts}
            customers={data.customers}
            onAddAccount={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
            onEditAccount={(acc) => {
              setEditingAccount(acc);
              setAccountModalOpen(true);
            }}
            onDeleteAccount={handleDeleteAccount}
            onAssignSlot={(accId, slot) => openAddCustomer(accId, slot)}
            onEditCustomer={(cust) => {
              setEditingCustomer(cust);
              setCustomerModalOpen(true);
            }}
            onCopy={handleCopy}
          />
        )}

        {tab === 'customers' && (
          <CustomersView
            accounts={data.accounts}
            customers={data.customers}
            onAddCustomer={() => openAddCustomer()}
            onEditCustomer={(cust) => {
              setEditingCustomer(cust);
              setCustomerModalOpen(true);
            }}
            onDeleteCustomer={handleDeleteCustomer}
            onExtendCustomer={handleExtendCustomer}
            onCopy={handleCopy}
          />
        )}
      </main>

      {accountModalOpen && (
        <AccountModal
          initial={editingAccount}
          onClose={() => {
            setAccountModalOpen(false);
            setEditingAccount(null);
          }}
          onSave={handleSaveAccount}
        />
      )}

      {customerModalOpen && (
        <CustomerModal
          accounts={data.accounts}
          customers={data.customers}
          initial={editingCustomer}
          presetAccountId={presetAccountId}
          presetSlot={presetSlot}
          onClose={() => {
            setCustomerModalOpen(false);
            setEditingCustomer(null);
            setPresetAccountId(undefined);
            setPresetSlot(undefined);
          }}
          onSave={handleSaveCustomer}
        />
      )}

      {toast && (
        <div className="toast">
          <CheckCircle2 size={16} color="#22c55e" />
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
