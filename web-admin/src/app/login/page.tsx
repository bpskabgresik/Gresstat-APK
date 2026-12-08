'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    router.replace('/sync');
  };

  return (
    <div className="container">
      <div className="card">
        <h1 className="text-xl font-bold mb-2">Masuk Admin GresStat</h1>
        <p className="text-sm text-gray-600 mb-4">
          Masukkan email dan kata sandi admin untuk mengakses halaman sinkronisasi.
        </p>

        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@example.com"
            />
          </div>

          <div className="mb-3">
            <label htmlFor="password">Kata Sandi</label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
          >
            {loading ? <span className="spinner"></span> Memuat... : 'Masuk'}
          </button>
        </form>

        <p className="mt-3 text-sm text-gray-500">
          Belum punya akun admin? Buat akun melalui Supabase Dashboard → Authentication → Users.
        </p>
      </div>
    </div>
  );
}