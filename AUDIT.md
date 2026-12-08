# Audit Kode GresStat (Gresstat-APK)

Tanggal audit: 2 Desember 2026 · Branch: `audit/api-bps-config` · Basis: `main` (commit `0851daa`)

## Ringkasan arsitektur

```
WebAPI BPS ──(BPS_WEBAPI_KEY, hanya di GitHub Actions)──► scripts/sinkron-indikator-bps.mjs
                                                              │ RPC sinkron_indikator_bps (SUPABASE_SECRET_KEY)
                                                              ▼
                                                    Supabase (Postgres + RLS)
                                                              ▲
Aplikasi Expo ──(EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY, baca saja via REST)──┘
```

Aplikasi **tidak memanggil WebAPI BPS secara langsung**. Data BPS ditarik oleh skrip sinkron yang
berjalan di GitHub Actions, lalu disimpan ke Supabase. Aplikasi hanya membaca Supabase lewat REST
(`/rest/v1/...`) dengan publishable key. Pola ini **sudah benar** dari sisi keamanan dan sebaiknya
dipertahankan (lihat S-1).

Catatan struktur folder dibanding instruksi:

- Tidak ada folder `supabase/` berisi config/client. Yang ada hanya `supabase/migrations/*.sql`.
  Klien Supabase berupa `fetch` manual yang diulang di 7 file `src/services/*`.
- `@supabase/supabase-js` tidak dipakai (tidak ada di `package.json`).
- `node_modules` belum terpasang di folder ini, jadi `npm run lint` belum bisa dijalankan.

---

## 1. Keamanan

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| S-1 | **Kritis (desain)** | Instruksi meminta `API_KEY` BPS dibaca dari env di dalam aplikasi. Di Expo, variabel `EXPO_PUBLIC_*` **ditanam ke bundle APK** dan bisa diekstrak siapa pun. Variabel tanpa prefiks itu tidak tersedia di aplikasi sama sekali. Jadi kunci BPS **tidak boleh** dipakai dari aplikasi. Tetap simpan di GitHub Actions secret (seperti sekarang). | `src/config/api.config.js` (baru) sengaja tidak memuat kunci |
| S-2 | Tinggi | `.gitignore` hanya mengabaikan `.env.local`. File `.env`, `.env.development.local`, dll. akan ikut ter-commit jika dibuat. | `.gitignore` |
| S-3 | Sedang | Kunci BPS dikirim di path URL (`/key/<kunci>`). Ini memang format WebAPI BPS, tetapi URL bisa tercatat di log proxy. Skrip sudah menelan detail error (`catch {}`) sehingga kunci tidak tercetak, dan itu bagus. Jangan menambah `console.log(url)`. | `scripts/sinkron-indikator-bps.mjs:78` |
| S-4 | Baik | Tidak ditemukan kunci `sb_secret_`, `sb_publishable_`, JWT, atau kunci BPS di riwayat git. RLS aktif dan hanya `SELECT` untuk `anon` di tiga tabel yang punya migrasi. Fungsi `sinkron_indikator_bps` hanya bisa dieksekusi `service_role`. | `supabase/migrations/*` |
| S-5 | Rendah | Tabel `publikasi_bps`, `brs_bps`, `infografis_bps`, `indicator_values`, `indicators` dipakai aplikasi tetapi **tidak punya migrasi** di repo, sehingga RLS/izinnya tidak bisa diaudit. | `src/services/*` |

## 2. Integrasi / parsing WebAPI BPS

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| B-1 | **Kritis** | `seri-bps.json` berisi **dua entri `inflasi`** dan **tidak ada `ekonomi`**. Pengecekan `config.length === 4` lolos, tetapi `every(code)` gagal, sehingga sinkron terjadwal **selalu gagal** dengan "Periksa seri yang dikonfigurasi". | `scripts/seri-bps.json:2-17` (diperbaiki di branch ini) |
| B-2 | Tinggi | Tidak satu pun entri di `seri-bps.json` punya `periodIds`, dan `penduduk`/`ipm`/`ekonomi` masih kosong (`id: ""`). Sinkron penuh tidak bisa jalan sampai ID diverifikasi dari respons WebAPI. Hanya mode `--uji-inflasi` yang punya konfigurasi lengkap. | `scripts/seri-bps.json` |
| B-3 | Sedang | `PASANG.md` menyuruh menyalin `scripts/seri-bps.example.json`, tetapi file itu tidak ada. | `PASANG.md:15` |
| B-4 | Sedang | Semua error fetch/parsing per seri digabung jadi satu pesan generik ("WebAPI tidak dapat dibaca atau metadata tidak cocok"). Aman untuk kunci, tetapi menyulitkan debugging (HTTP 4xx vs label berubah vs JSON rusak). Sebaiknya bedakan jenis error tanpa mencetak URL. | `scripts/sinkron-indikator-bps.mjs:85-87` |
| B-5 | Rendah | Base URL dan domain `3525` di-hardcode di skrip. Sekarang dipindah ke `src/config/api.config.js`. | `scripts/sinkron-indikator-bps.mjs:78` |
| B-6 | Info | Kunci `datacontent` dirangkai `vervar + var + turvar + tahun + turtahun`, sesuai format WebAPI. Validasi label dimensi dan rentang nilai (IPM 0–100, penduduk bilangan bulat) sudah baik. | `scripts/sinkron-indikator-bps.mjs:35` |

## 3. Koneksi Supabase

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| C-1 | **Kritis (lokal)** | Tidak ada `.env.local` di folder ini, dan juga tidak ada `.env.example`. Tanpa `EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, **semua layar data menampilkan error**. | root proyek |
| C-2 | Tinggi | Migrasi hanya membuat `berita_bps`, `indikator_strategis_bps` (+ view), dan `agenda_statify`. Migrasi `indikator_strategis` melakukan `UPDATE public.infografis_bps` yang tabelnya tidak dibuat di repo, sehingga di proyek Supabase baru migrasi ini **gagal**. | `supabase/migrations/20261130120000_indikator_strategis.sql:96` |
| C-3 | Sedang | Pembacaan env dan validasi URL/key disalin di 7 service dengan pesan error berbeda-beda. Rawan tidak konsisten. Sekarang dipusatkan di `src/config/api.config.js`. | `src/services/*.js:1-2` |
| C-4 | Sedang | Timeout di `useBpsQuery` selalu berpesan "Koneksi ke Supabase habis waktu" (12 dtk). Tidak ada retry otomatis atau cache offline; saat offline, layar kosong dan menampilkan error. | `src/hooks/useBpsQuery.js:13` |
| C-5 | Rendah | `getRiwayatEkonomi` masih membaca tabel lama `indicator_values` dan menggabungkannya dengan data sinkron. Jika tabel lama dihapus, error disembunyikan karena `allSettled`. | `src/services/indikatorStrategisBps.js:63` |

## 4. State management

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| M-1 | Sedang | `useBpsQuery` dengan `enabled = false` mengembalikan `status: 'loading'` selamanya. `BerandaScreen` dan `DataStrategisScreen` menonaktifkan query saat tidak fokus, jadi setiap kembali ke tab akan **fetch ulang dari nol** dan sempat menampilkan "Memuat…" walau data sudah ada. | `src/hooks/useBpsQuery.js:9,33` |
| M-2 | Sedang | Tidak ada cache bersama: Beranda dan Data Strategis memanggil `getIndikatorStrategis` secara terpisah. | `BerandaScreen.js:21`, `DataStrategisScreen.js:125` |
| M-3 | Rendah | `load` harus referensi stabil (fungsi modul). Jika suatu saat dilewatkan inline arrow function, efek akan loop tanpa henti. Perlu dicatat di JSDoc hook. | `src/hooks/useBpsQuery.js:30` |
| M-4 | Rendah | Satu baris tidak valid membuat seluruh daftar gagal (`rows.map(mapX)` melempar error, `rows.some(...)` menolak semua). Lebih tahan bila baris buruk dilewati dan dicatat. | `src/services/*` |

## 5. Data tidak terupdate / data contoh

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| D-1 | **Tinggi** | Jadwal sinkron dimatikan (`BPS_SYNC_ENABLED` belum `true`), dan bila dinyalakan pun gagal (B-1, B-2). Akibatnya angka indikator **hanya berasal dari seed migrasi** (ekonomi 2025, penduduk 2024, IPM 2025, inflasi Okt 2026) dan tidak pernah diperbarui. | `.github/workflows/sinkron-indikator-bps.yml:18` |
| D-2 | Tinggi | Layar **Detail Data Strategis (PDRB ADHB)** memakai angka contoh Figma yang di-hardcode (Rp 84.218,4 M, +5,12%), dan CSV yang diekspor bersumber "Contoh desain Figma". | `DetailDataStrategisScreen.js:26-33,148`, `exportPdrbCsv.js:31` |
| D-3 | Tinggi | Layar **Tabel Statistik** memakai angka contoh (`tabelPDRB.js`). Tombol "Unduh Data" menampilkan "Unduh Berhasil · File telah tersimpan" padahal **tidak ada file yang disimpan**, dan "Buka File" tidak melakukan apa pun. | `TabelStatistikScreen.js:135,166-186` |
| D-4 | Sedang | Berita dan infografis contoh (`src/data/berita.js`, `infografis.js`) masih tampil berdampingan dengan data Supabase. Sudah diberi label "Contoh", tetapi perlu diputuskan apakah dihapus sebelum rilis. | `src/data/*` |

## 6. UI/UX

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| U-1 | Sedang | Tombol notifikasi dan pencarian suara di 4 layar hanya memunculkan `Alert` "belum tersedia". Lebih baik disembunyikan sampai fiturnya ada. | Beranda, Data Strategis, Publikasi, Berita, Profil |
| U-2 | Sedang | Tidak ada pull-to-refresh. Pengguna tidak punya cara memuat ulang data selain berpindah tab. | layar daftar |
| U-3 | Rendah | Data Strategis: saat `status === 'error'`, hanya kartu ekonomi yang tetap tampil (filter `status === 'ready' \|\| item.id === 'ekonomi'`), tiga indikator lain hilang tanpa penjelasan per kartu. | `DataStrategisScreen.js:252` |
| U-4 | Rendah | Banyak `Pressable` di Tabel Statistik tanpa `accessibilityRole`/label. | `TabelStatistikScreen.js` |

## 7. Kebersihan kode & konfigurasi

| ID | Tingkat | Temuan | Lokasi |
|----|---------|--------|--------|
| K-1 | Sedang | 11 file cadangan (`*.backup`, `*.before-*.js`) ada di `src/`. File `.js` cadangan ikut di-lint dan membingungkan pencarian. Riwayat sudah ada di git, jadi aman dihapus. | `src/components`, `src/data`, `src/screens`, `src/services` |
| K-2 | Rendah | Modul tidak terpakai: `src/data/LayananSemua.js`, `src/data/layanan.js`, `src/services/indikatorPublik.js`, `src/screens/PreviewKomponenScreen.js` (+ `src/data/indikator.js` yang hanya dipakai Preview). | — |
| K-3 | Rendah | `AGENTS.md` mewajibkan Expo Router (`src/app/`), padahal proyek memakai React Navigation (`src/navigation/NavApp.js`). Salah satunya perlu diselaraskan. | `AGENTS.md` |
| K-4 | Rendah | `app.json` belum punya `android.package`, `ios.bundleIdentifier`, dan konfigurasi splash. Ini wajib sebelum `eas build` untuk APK. | `app.json` |
| K-5 | Rendah | `App.js` tidak diindentasi (gaya berbeda dari file lain). | `App.js`, `TabelStatistikScreen.js` |

---

## Perubahan di branch ini (Fase 2.1)

1. **`src/config/api.config.js`** (baru): satu sumber untuk `BPS_API.BASE_URL`, `BPS_API.DOMAIN = '3525'`,
   `BPS_API.LANG`, pembuat URL `buildBpsUrl()` yang **menerima kunci sebagai argumen** (tidak
   membaca env di aplikasi), serta konfigurasi publik Supabase `SUPABASE` + `getSupabaseConfig()`.
2. **7 service** di `src/services/` memakai `getSupabaseConfig()` (perbaikan C-3). Pesan error masing-masing tetap.
3. **`scripts/sinkron-indikator-bps.mjs`** memakai `buildBpsUrl()` dari config (B-5).
4. **`scripts/seri-bps.json`**: entri duplikat `inflasi` pertama diganti `ekonomi`, dan `inflasi`
   diisi dengan ID terverifikasi dari `seri-bps.inflasi.json` (B-1). ID ekonomi/penduduk/IPM tetap
   perlu diisi (B-2).
5. **`.env.example`** (baru) dan **`.gitignore`** diperketat (S-2, C-1).
6. **`package.json`**: skrip `sinkron:uji` untuk uji baca WebAPI secara lokal memakai `.env.local`.

## Langkah lanjutan yang disarankan (urut prioritas)

1. Salin `.env.example` ke `.env.local`, isi URL dan publishable key Supabase (C-1).
2. Isi ID seri `ekonomi`, `penduduk`, `ipm` + `periodIds` di `seri-bps.json`, uji dengan
   `npm run sinkron:uji`, lalu set `BPS_SYNC_ENABLED=true` (B-2, D-1).
3. Tambahkan migrasi untuk 5 tabel yang belum ada (C-2, S-5).
4. Ganti data contoh PDRB dan perbaiki modal "Unduh Berhasil" palsu (D-2, D-3).
5. Perbaiki `useBpsQuery`: simpan data terakhir saat tidak fokus + pull-to-refresh (M-1, U-2).
6. Hapus file cadangan dan modul tidak terpakai (K-1, K-2).
