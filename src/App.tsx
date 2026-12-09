import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  Tv,
  Upload,
  Users,
} from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AccountsView } from './components/AccountsView';
import { AuthView } from './components/AuthView';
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
import { fetchCloudData, saveCloudData, supabase } from './supabase';
import { AppData, CustomerSubscription, NetflixAccount } from './types';
import { addDaysISO, todayISO } from './utils';

type Tab = 'dashboard' | 'accounts' | 'customers';
type SyncStatus = 'loading' | 'syncing' | 'synced' | 'error';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');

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
  const cloudReadyRef = useRef(false);
  const skipNextCloudSaveRef = useRef(false);
  const lastSavedJsonRef = useRef('');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Auth session lifecycle
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      if (!active) return;
      setSession(s);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user?.id;

  const pullFromCloud = useCallback(
    async (uid: string, notify = false) => {
      setSyncStatus('syncing');
      try {
        const cloudData = await fetchCloudData(uid);
        if (cloudData) {
          const serialized = JSON.stringify(cloudData);
          lastSavedJsonRef.current = serialized;
          skipNextCloudSaveRef.current = true;
          setData(cloudData);
          saveAppData(cloudData);
        } else {
          // First-time cloud setup: upload local data so existing records aren't lost
          const localData = loadAppData();
          await saveCloudData(uid, localData);
          lastSavedJsonRef.current = JSON.stringify(localData);
        }
        cloudReadyRef.current = true;
        setSyncStatus('synced');
        if (notify) showToast('Data berhasil disinkronkan dari cloud.');
      } catch (err) {
        console.error('Supabase sync load error:', err);
        cloudReadyRef.current = true;
        setSyncStatus('error');
        if (notify) showToast('Gagal mengambil data dari cloud.');
      }
    },
    [showToast]
  );

  // Initial cloud fetch & Realtime subscription when signed in
  useEffect(() => {
    if (!userId) {
      cloudReadyRef.current = false;
      return;
    }

    pullFromCloud(userId, false);

    const channel = supabase
      .channel(`netman_store_${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'netman_store',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = (payload.new as { data?: AppData } | null)?.data;
          if (
            incoming &&
            Array.isArray(incoming.accounts) &&
            Array.isArray(incoming.customers)
          ) {
            const serialized = JSON.stringify(incoming);
            if (serialized === lastSavedJsonRef.current) return;
            lastSavedJsonRef.current = serialized;
            skipNextCloudSaveRef.current = true;
            setData({
              accounts: incoming.accounts,
              customers: incoming.customers,
            });
            saveAppData(incoming);
            setSyncStatus('synced');
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, pullFromCloud]);

  // Save locally & sync to Supabase whenever data changes
  useEffect(() => {
    saveAppData(data);
    if (!userId || !cloudReadyRef.current) return;

    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const serialized = JSON.stringify(data);
    if (serialized === lastSavedJsonRef.current) return;

    let cancelled = false;
    setSyncStatus('syncing');
    saveCloudData(userId, data)
      .then(() => {
        if (cancelled) return;
        lastSavedJsonRef.current = serialized;
        setSyncStatus('synced');
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Supabase save error:', err);
        setSyncStatus('error');
        showToast('Gagal menyimpan ke cloud. Cek koneksi / tabel Supabase.');
      });

    return () => {
      cancelled = true;
    };
  }, [data, userId, showToast]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    showToast('Berhasil keluar.');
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

  if (authLoading) {
    return (
      <div className="auth-page">
        <div style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <RefreshCw size={18} className="spin" />
          Memuat NetMan...
        </div>
      </div>
    );
  }

  if (!session) {
    return <AuthView />;
  }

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

  const syncLabel =
    syncStatus === 'synced'
      ? 'Cloud Tersinkron'
      : syncStatus === 'syncing' || syncStatus === 'loading'
      ? 'Menyinkronkan...'
      : 'Gagal Sinkron';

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
          <strong>Sinkronisasi & Backup</strong>
          <div style={{ marginBottom: 10, wordBreak: 'break-all' }}>
            {session.user.email}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              className="btn btn-sm"
              onClick={() => userId && pullFromCloud(userId, true)}
            >
              <RefreshCw
                size={13}
                className={syncStatus === 'syncing' ? 'spin' : ''}
              />
              Sinkronkan Sekarang
            </button>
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
            <button className="btn btn-sm" onClick={handleLogout}>
              <LogOut size={13} />
              Keluar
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
              type="button"
              className={`sync-pill ${syncStatus}`}
              onClick={() => userId && pullFromCloud(userId, true)}
              title="Klik untuk sinkronisasi ulang dari cloud"
              style={{ cursor: 'pointer' }}
            >
              {syncStatus === 'error' ? (
                <CloudOff size={14} />
              ) : syncStatus === 'syncing' || syncStatus === 'loading' ? (
                <RefreshCw size={14} className="spin" />
              ) : (
                <Cloud size={14} />
              )}
              {syncLabel}
            </button>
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
            <button
              className="btn"
              onClick={handleLogout}
              title={`Keluar (${session.user.email})`}
            >
              <LogOut size={15} />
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
