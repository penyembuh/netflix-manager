import React, { useState } from 'react';
import { Lock, LogIn, Mail, UserPlus } from 'lucide-react';
import { supabase } from '../supabase';

export function AuthView() {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Email dan password wajib diisi.');
      return;
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });
        if (signInError) throw signInError;
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setInfo(
            'Akun dibuat! Cek inbox email Anda untuk konfirmasi, lalu silakan masuk.'
          );
          setMode('login');
        }
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Terjadi kesalahan saat autentikasi.';
      if (message.toLowerCase().includes('invalid login credentials')) {
        setError('Email atau password salah.');
      } else if (message.toLowerCase().includes('email not confirmed')) {
        setError('Email belum dikonfirmasi. Cek inbox/spam email Anda dulu.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand" style={{ justifyContent: 'center', marginBottom: 8 }}>
          <div className="brand-logo">N</div>
          <div>
            <div className="brand-title">NetMan</div>
            <div className="brand-sub">Netflix Sharing Manager</div>
          </div>
        </div>

        <h2 className="auth-title">
          {mode === 'login' ? 'Masuk ke Akun Admin' : 'Buat Akun Admin'}
        </h2>
        <p className="auth-sub">
          {mode === 'login'
            ? 'Gunakan email & password yang sama di PC dan HP agar data sinkron otomatis.'
            : 'Daftar sekali saja, lalu login dengan akun yang sama di PC dan HP.'}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label htmlFor="auth-email">Email</label>
            <div className="auth-input-wrap">
              <Mail size={15} className="auth-input-icon" />
              <input
                id="auth-email"
                type="email"
                className="input auth-input"
                placeholder="nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <div className="auth-input-wrap">
              <Lock size={15} className="auth-input-icon" />
              <input
                id="auth-password"
                type="password"
                className="input auth-input"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                required
              />
            </div>
          </div>

          {error && <div className="auth-alert auth-alert-error">{error}</div>}
          {info && <div className="auth-alert auth-alert-info">{info}</div>}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', justifyContent: 'center', padding: '10px 14px' }}
            disabled={loading}
          >
            {mode === 'login' ? <LogIn size={16} /> : <UserPlus size={16} />}
            {loading
              ? 'Memproses...'
              : mode === 'login'
              ? 'Masuk'
              : 'Daftar Akun'}
          </button>
        </form>

        <div className="auth-switch">
          {mode === 'login' ? (
            <>
              Belum punya akun?{' '}
              <button
                type="button"
                className="auth-link"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                  setInfo(null);
                }}
              >
                Daftar sekarang
              </button>
            </>
          ) : (
            <>
              Sudah punya akun?{' '}
              <button
                type="button"
                className="auth-link"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setInfo(null);
                }}
              >
                Masuk di sini
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
