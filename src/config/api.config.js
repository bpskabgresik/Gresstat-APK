// Konfigurasi API GresStat: satu sumber untuk WebAPI BPS dan Supabase.
//
// PENTING: kunci WebAPI BPS TIDAK dibaca di sini. Semua variabel EXPO_PUBLIC_* ditanam
// ke dalam bundle APK dan bisa diekstrak siapa pun. Kunci BPS hanya dipakai oleh
// scripts/sinkron-indikator-bps.mjs (GitHub Actions), yang menyimpan hasilnya ke Supabase.
// Aplikasi hanya membaca Supabase memakai publishable key (aman untuk publik, dibatasi RLS).
//
// File ini juga diimpor oleh skrip Node, jadi jangan impor modul React Native di sini.

export const BPS_API = Object.freeze({
  BASE_URL: 'https://webapi.bps.go.id/v1/api',
  DOMAIN: '3525', // Kabupaten Gresik
  LANG: 'ind',
  TIMEOUT_MS: 25000,
});

/**
 * Bangun URL WebAPI BPS, mis. buildBpsUrl(['list', 'model', 'data'], { var: '414', th: '126' }, key)
 * → .../list/model/data/domain/3525/var/414/th/126/key/<key>?lang=ind
 * Kunci wajib dioper oleh pemanggil (skrip server); jangan pernah mencetak URL hasilnya ke log.
 */
export function buildBpsUrl(segments, params, key) {
  if (!key) throw new Error('Kunci WebAPI BPS belum diatur.');
  const path = [...segments, 'domain', BPS_API.DOMAIN];
  for (const [name, value] of Object.entries(params ?? {})) {
    path.push(name, Array.isArray(value) ? value.join(';') : String(value));
  }
  path.push('key', key);
  // Daftar nilai dipisah ';' tanpa di-encode, sesuai format WebAPI BPS.
  const encoded = path.map((part) => encodeURIComponent(part).replace(/%3B/gi, ';'));
  return BPS_API.BASE_URL + '/' + encoded.join('/') + '?lang=' + BPS_API.LANG;
}

// Expo hanya mengganti process.env.EXPO_PUBLIC_* bila ditulis lengkap dengan notasi titik.
export const SUPABASE = Object.freeze({
  URL: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, ''),
  PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
});

export function isSupabaseConfigured() {
  return Boolean(SUPABASE.URL?.startsWith('https://') && SUPABASE.PUBLISHABLE_KEY?.startsWith('sb_publishable_'));
}

/**
 * Kembalikan { url, headers } untuk membaca REST Supabase, atau lempar error dengan pesan
 * `message` bila .env.local belum diisi.
 */
export function getSupabaseConfig(message = 'Periksa URL dan publishable key Supabase di .env.local.') {
  if (!isSupabaseConfigured()) throw new Error(message);
  return {
    url: SUPABASE.URL,
    headers: { apikey: SUPABASE.PUBLISHABLE_KEY, Accept: 'application/json' },
  };
}
