'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';

type Indikator = 'semua' | 'ekonomi' | 'penduduk' | 'ipm' | 'inflasi';

const INDIKATOR_OPTIONS: Record<Indikator, string> = {
  semua: 'Semua Indikator',
  ekonomi: 'Ekonomi (PDRB)',
  penduduk: 'Penduduk',
  ipm: 'Indeks Pembangunan Manusia (IPM)',
  inflasi: 'Inflasi',
};

export default function SyncPage() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [selected, setSelected] = useState<Indikator>('semua');
  const [statusMsg, setStatusMsg] = useState('');
  const [statusType, setStatusType] = useState<'success' | 'error' | 'info'>('info');
  const router = useRouter();

  useEffect(() => {
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        router.replace('/login');
        return;
      }
      setSession(data.session);

      // Listen for auth changes
      const { data: sub } = supabase.auth.onAuthStateChange((event, sess) => {
        if (event === 'SIGNED_OUT') {
          router.replace('/login');
        }
        setSession(sess);
      });

      return () => sub?.subscription?.unsubscribe();
    };

    init();
  }, [router]);

  const handleSync = async () => {
    setLoading(true);
    setResult(null);
    setStatusMsg('');
    setSyncing(true);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL!}/functions/v1/sync-bps`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${session?.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ indikator: selected }),
        }
      );

      const json = await res.json();

      if (!res.ok || !json.success) {
        setStatusType('error');
        setStatusMsg(json.error || 'Sinkronisasi gagal. Coba lagi nanti.');
        setResult(json);
        return;
      }

      setStatusType('success');
      setStatusMsg('Sinkronisasi berhasil!');
      setResult(json.results);
    } catch (err: any) {
      setStatusType('error');
      setStatusMsg(err.message || 'Terjadi kesalahan jaringan.');
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  if (!session) return null;

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 className="text-xl font-bold">Admin GresStat</h1>
          <p className="text-sm text-gray-600">
            Sinkronisasi data statistik BPS Kabupaten Gresik ke Supabase
          </p>
        </div>
        <button
          onClick={handleLogout}
          className="btn btn-danger"
          disabled={syncing}
        >
          Keluar
        </button>
      </div>

      {statusMsg && (
        <div className={`alert alert-${statusType}`} role="alert">
          {statusMsg}
        </div>
      )}

      <div className="card">
        <h2 className="font-bold mb-3">Sinkronisasi Manual</h2>
        <p className="text-sm text-gray-600 mb-3">
          Pilih indikator yang ingin disinkronkan dari WebAPI BPS ke Supabase.
        </p>

        <div className="mb-3">
          <label htmlFor="indikator">Pilih Indikator</label>
          <select
            id="indikator"
            value={selected}
            onChange={(e) => setSelected(e.target.value as Indikator)}
            disabled={syncing}
          >
            {Object.entries(INDIKATOR_OPTIONS).map(([key, label]) => (
              <option key={key} value={key as Indikator}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={handleSync}
          className="btn btn-primary"
          disabled={syncing}
        >
          {syncing ? (
            <>
              <span className="spinner"></span>
              Sedang menyinkronkan…
            </>
          ) : (
            'Sinkron Sekarang'
          )}
        </button>

        {result && (
          <div className="mt-3">
            <h3 className="font-bold mb-2">Hasil</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Indikator</th>
                  <th>Status</th>
                  <th>Jumlah Baris</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(result).map(([kode, val]: [string, any]) => (
                  <tr key={kode}>
                    <td>{kode}</td>
                    <td>
                      <span className={`badge ${val.success ? 'badge-success' : 'badge-error'}`}>
                        {val.success ? 'Berhasil' : 'Gagal'}
                      </span>
                    </td>
                    <td>{val.rows ?? '-'} {val.error ? `· ${val.error}` : ''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h2 className="font-bold mb-2">Info</h2>
        <p className="text-sm text-gray-600">
          Aplikasi seluler GresStat akan menampilkan data terbaru setelah
          sinkronisasi selesai dan aplikasi di-refresh. Tidak perlu rilis
          versi aplikasi baru.
        </p>
      </div>
    </div>
  );
}