# GresStat · Beranda dan indikator strategis

## Pasang di proyek

1. Buat cadangan lokal dari perubahan yang belum disimpan. Ekstrak ZIP di folder yang berisi `package.json`. Jika layar Beranda sudah dikustomisasi, gabungkan perubahan pada `BerandaScreen.js` dengan versi lokal.
2. Paket memakai hook `useBpsQuery` dari tahap BRS, grafik dari tahap Grafik Indikator Prioritas, serta komponen pratinjau dan layanan data dari tahap Infografis Supabase. Pastikan ketiga tahap itu sudah terpasang. Struktur navigator yang dipakai adalah tab `Data Strategis` dan layar root `DetailInfografis`.
3. Jalankan isi `supabase/migrations/20261130120000_indikator_strategis.sql` dari SQL Editor. Tabel `public.infografis_bps` dan dua entri awalnya harus sudah ada. Migrasi membuat empat indikator yang tersedia tanpa login dan menyetel tautan infografik ekonomi serta IPM sesuai tautan Gresik yang diberikan.
4. Gunakan `.env.local` yang sudah dipakai untuk Supabase, lalu jalankan `npx expo start -c`. Uji lima pintasan Layanan Beranda, keempat kartu indikator, tombol sumber, dan kembali dari layar visual ke Data Strategis. Tabel PDRB tetap tersedia dari Data Strategis.

Data awal menampilkan ekonomi 2025 (4,91%), penduduk 2024 (1.327.497 jiwa), IPM 2025 (79,69) dan inflasi Oktober 2026 (3,07% y-on-y). Inflasi Oktober merujuk pada berita InfoPublik yang mengutip BRS BPS Gresik. Jumlah penduduk memakai baris total Kabupaten Gresik pada tabel 2024. Kedua indikator itu menampilkan visual ringkasan GresStat dengan tautan sumber. Ekonomi dan IPM menggunakan detail Infografis Supabase.

## Menyalakan sinkronisasi WebAPI BPS

1. Daftar di [WebAPI BPS](https://webapi.bps.go.id/developer/), lalu verifikasi seri untuk domain Kabupaten Gresik `3525` di [dokumentasi WebAPI](https://webapi.bps.go.id/documentation/). Cari empat variabel yang sesuai. Periksa isi respons langsung untuk `var`, `vervar`, `turvar`, `tahun` dan `turtahun`.
2. Salin `scripts/seri-bps.example.json` menjadi `scripts/seri-bps.json`. Untuk setiap seri, salin nilai `val` sebagai string ke `id`, salin `label` dari respons WebAPI, lalu tentukan `sourceUrl` yang mewakili seri tersebut. Pilih total kabupaten dan satuan yang cocok. Ekonomi memakai laju pertumbuhan tahunan PDRB ADHK. Penduduk memakai jumlah jiwa, IPM memakai nilai indeks, dan inflasi memakai IHK umum y-on-y per bulan. Untuk ekonomi, penduduk, dan IPM, isi `allYear` dengan dimensi periode tahunan. Inflasi membaca subperiode dengan label bulan bahasa Indonesia. Jika API memakai label subperiode lain atau membatasi tahun dalam satu respons, sesuaikan pembaca dengan respons aktual sebelum mengaktifkan jadwal.
3. Di repo GitHub yang berisi proyek, simpan `BPS_WEBAPI_KEY` dan `SUPABASE_SECRET_KEY` sebagai **Actions secrets**. Gunakan secret key Supabase awalan `sb_secret_`. Simpan `SUPABASE_URL` sebagai **Actions variable** dengan URL proyek. Simpan kunci hanya di GitHub Actions. Setelah konfigurasi seri diverifikasi, set **Actions variable** `BPS_SYNC_ENABLED` ke `true`.
4. Jalankan workflow **Sinkron Indikator GresStat** secara manual, periksa hasilnya, lalu biarkan jadwal berjalan setiap hari sekitar **06.27 WIB**. GitHub menjalankan jadwal dari branch default. Buka ulang Beranda dan Data Strategis untuk membaca periode terbaru.
5. Untuk mengaitkan infografik resmi ke periode baru, tambahkan entri di `infografis_bps` dan isi `infografis_id` pada baris indikator periode yang sama. Selama belum ditautkan, aplikasi membuka visual GresStat untuk periode tersebut. Jika nilainya direvisi, sinkronisasi memakai sumber seri dan melepaskan tautan visual lama agar angka sebelum revisi tidak ikut ditampilkan.

Jadwal belum diaktifkan di repositori. Pemetaan seri, migrasi Supabase, dan hasil Android perlu diverifikasi pada proyek GresStat.

## Menyalakan sinkronisasi BRS dari WebAPI BPS

Tab **Publikasi → BRS** membaca tabel `public.rilis_brs`, yang diisi dari WebAPI BPS (`pressrelease`, domain `3525`) oleh `scripts/sinkron-brs-bps.mjs`. Angka PDRB BRS ekonomi tetap diambil dari `public.brs_bps` dan digabung berdasarkan tanggal rilis yang sama. Sebelum tabel baru ada, aplikasi tetap menampilkan isi `brs_bps`.

1. Jalankan isi `supabase/migrations/20261202100000_rilis_brs.sql` dari SQL Editor Supabase.
2. Uji baca dengan `npm run sinkron:brs:uji`. Perintah ini membaca `BPS_WEBAPI_KEY` dari `.env.local` dan tidak menyimpan apa pun.
3. Isi tabel dengan `npm run sinkron:brs`. Perintah ini memerlukan `SUPABASE_URL` dan `SUPABASE_SECRET_KEY` di `.env.local`.
4. Agar BRS baru masuk otomatis setiap hari, set **Actions variable** `BRS_SYNC_ENABLED` ke `true`. Job `brs` di workflow **Sinkron Indikator GresStat** memakai secret yang sama dengan sinkron indikator. Jalankan manual dengan opsi **Simpan hasil ke Supabase** untuk menyimpan; tanpa opsi itu job hanya uji baca.

Tombol unduh di detail BRS membuka PDF resmi dari WebAPI BPS. ID BRS di WebAPI berbeda dengan ID di URL halaman web BPS, jadi URL halaman tidak dibentuk dari ID.

## Konten dan tabel statistik dari WebAPI BPS

Semua tab kini membaca data WebAPI BPS (domain `3525`) yang disalin ke Supabase oleh skrip sinkron. Kunci WebAPI hanya dipakai skrip, tidak ikut ke APK.

| Bagian aplikasi | Tabel Supabase | Skrip |
| --- | --- | --- |
| Beranda & Data Strategis (ekonomi, penduduk, IPM, inflasi) | `indikator_strategis_bps` | `npm run sinkron:indikator` |
| Publikasi → BRS | `rilis_brs` | `npm run sinkron:brs` |
| Berita, Publikasi, Infografis | `rilis_berita`, `rilis_publikasi`, `rilis_infografis` | `npm run sinkron:konten` |
| Tabel Statistik (± 990 tabel dinamis) | `tabel_statistik` | `npm run sinkron:tabel` |

1. Terapkan migrasi: `npm run db:push` (CLI v3 memakai `--remote` untuk proyek yang ditautkan).
2. Isi data: `npm run sinkron:semua`, atau satu per satu. Tambahkan `:uji` (mis. `npm run sinkron:konten:uji`) untuk uji baca tanpa menyimpan. Sinkron tabel memakan ± 15 menit karena WebAPI membatasi laju permintaan.
3. Jadwal harian di GitHub Actions aktif bila Actions variable `BPS_SYNC_ENABLED` bernilai `true`.

Catatan data:
- WebAPI menerima paling banyak 3 tahun per permintaan; tabel statistik menyimpan 3 tahun terbaru, deret lengkap tetap di situs BPS.
- Penduduk memakai proyeksi resmi (var 28, ribu jiwa → jiwa).
- Laju PDRB 2023 pada var 38 berisi angka 100 (bukan laju), sehingga dilewati. Inflasi y-on-y dicocokkan dengan ringkasan BRS IHK karena sel November 2026 di var 414 berisi angka y-to-d.
