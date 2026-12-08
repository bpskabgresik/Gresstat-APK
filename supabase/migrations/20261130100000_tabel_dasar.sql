-- Tabel dasar GresStat yang dibaca aplikasi tetapi sebelumnya dibuat manual tanpa migrasi:
-- infografis_bps, publikasi_bps, brs_bps, indicators, indicator_values.
-- Struktur dan data awal disalin dari proyek Supabase lama (2 Desember 2026).
-- Semua tabel: RLS aktif, hanya SELECT untuk anon/authenticated. Isi/ubah lewat SQL Editor.
BEGIN;

-- Infografis resmi BPS (src/services/infografisBps.js)
CREATE TABLE IF NOT EXISTS public.infografis_bps (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  topik text NOT NULL CHECK (btrim(topik) <> ''),
  tahun_data integer NOT NULL CHECK (tahun_data BETWEEN 1900 AND 2100),
  tanggal_rilis date NOT NULL,
  ringkasan text NOT NULL DEFAULT '',
  url_sumber text NOT NULL CHECK (
    url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/(id|en)/(infographic([/?#]|$)|pressrelease/)'
  ),
  url_gambar text CHECK (url_gambar IS NULL OR url_gambar ~ '^https://')
);

-- Publikasi BPS (src/services/publikasiBps.js)
CREATE TABLE IF NOT EXISTS public.publikasi_bps (
  nomor_publikasi text PRIMARY KEY CHECK (nomor_publikasi ~ '^[0-9]{5}[.][0-9]{5}$'),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  nomor_katalog text NOT NULL CHECK (btrim(nomor_katalog) <> ''),
  tanggal_rilis date NOT NULL,
  ukuran_mb numeric NOT NULL CHECK (ukuran_mb >= 0),
  ringkasan text NOT NULL DEFAULT '',
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/(id|en)/publication/')
);

-- Angka PDRB dari BRS ekonomi, digabung ke public.rilis_brs berdasarkan tanggal rilis
-- (src/services/brsBps.js). Isi satu baris per BRS pertumbuhan ekonomi tahunan; id: ekonomi-gresik-<tahun>.
CREATE TABLE IF NOT EXISTS public.brs_bps (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  tahun_data integer NOT NULL CHECK (tahun_data BETWEEN 1900 AND 2100),
  tanggal_rilis date NOT NULL,
  ringkasan text NOT NULL DEFAULT '',
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/(id|en)/pressrelease/'),
  pertumbuhan_persen numeric,
  pdrb_adhb_miliar numeric CHECK (pdrb_adhb_miliar IS NULL OR pdrb_adhb_miliar >= 0),
  pdrb_adhk_miliar numeric CHECK (pdrb_adhk_miliar IS NULL OR pdrb_adhk_miliar >= 0),
  pangsa_industri_pengolahan_persen numeric CHECK (
    pangsa_industri_pengolahan_persen IS NULL OR pangsa_industri_pengolahan_persen BETWEEN 0 AND 100
  )
);

-- Deret historis pertumbuhan ekonomi (src/services/indikatorStrategisBps.js → getRiwayatEkonomi)
CREATE TABLE IF NOT EXISTS public.indicators (
  code text PRIMARY KEY CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text NOT NULL,
  area_name text NOT NULL,
  unit text NOT NULL
);

CREATE TABLE IF NOT EXISTS public.indicator_values (
  indicator_code text NOT NULL REFERENCES public.indicators (code) ON UPDATE CASCADE ON DELETE CASCADE,
  reference_year integer NOT NULL CHECK (reference_year BETWEEN 1900 AND 2100),
  value numeric NOT NULL,
  source_title text NOT NULL,
  source_url text NOT NULL CHECK (source_url ~ '^https://(gresikkab[.]bps[.]go[.]id|ppid[.]gresikkab[.]go[.]id)/'),
  published_on date,
  PRIMARY KEY (indicator_code, reference_year)
);

-- Akses: baca publik saja
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['infografis_bps', 'publikasi_bps', 'brs_bps', 'indicators', 'indicator_values'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_baca_publik', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)', t || '_baca_publik', t);
  END LOOP;
END;
$$;

-- Data awal
INSERT INTO public.infografis_bps (id, judul, topik, tahun_data, tanggal_rilis, ringkasan, url_sumber, url_gambar)
VALUES
  ('pertumbuhan-ekonomi-gresik-2025', 'Ekonomi Kabupaten Gresik Tahun 2025 Tumbuh 4,91 Persen', 'Ekonomi', 2025,
    DATE '2026-03-02', 'Ekonomi Kabupaten Gresik tumbuh 4,91% dibandingkan tahun 2024.',
    'https://gresikkab.bps.go.id/id/infographic?id=87', NULL),
  ('ipm-gresik-2025', 'Indeks Pembangunan Manusia Kabupaten Gresik 2025', 'Sosial', 2025,
    DATE '2025-12-01', 'IPM Kabupaten Gresik mencapai 79,69 pada 2025, meningkat 0,96% dibandingkan tahun sebelumnya.',
    'https://gresikkab.bps.go.id/id/infographic?id=79', NULL)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.publikasi_bps (nomor_publikasi, judul, nomor_katalog, tanggal_rilis, ukuran_mb, ringkasan, url_sumber)
VALUES
  ('35250.26002', 'Kabupaten Gresik Dalam Angka 2026', '1102001.3525', DATE '2026-02-27', 12.93,
    'Publikasi tahunan berisi statistik Kabupaten Gresik untuk mendukung perencanaan pembangunan daerah.',
    'https://gresikkab.bps.go.id/id/publication/2026/02/27/5cb431e28582e365334b4ed7/kabupaten-gresik-dalam-angka-2026.html'),
  ('35250.26003', 'Produk Domestik Regional Bruto Kabupaten Gresik Menurut Lapangan Usaha 2021–2025', '9302021.3525',
    DATE '2026-04-06', 8.09,
    'Memuat perkembangan PDRB Gresik menurut lapangan usaha, atas dasar harga berlaku dan harga konstan 2010.',
    'https://gresikkab.bps.go.id/id/publication/2026/04/06/00a4afaa73beb8c7e50445ae/gross-regional-domestic-product-of-gresik-regency-by-industry-2021-2025.html')
ON CONFLICT (nomor_publikasi) DO NOTHING;

INSERT INTO public.brs_bps (id, judul, tahun_data, tanggal_rilis, ringkasan, url_sumber,
  pertumbuhan_persen, pdrb_adhb_miliar, pdrb_adhk_miliar, pangsa_industri_pengolahan_persen)
VALUES
  ('ekonomi-gresik-2025', 'Ekonomi Kabupaten Gresik Tahun 2025 Tumbuh 4,91 Persen', 2025, DATE '2026-03-02',
    'Ekonomi Gresik tumbuh 4,91% dibandingkan 2024. Industri pengolahan menyumbang 52,58% terhadap PDRB dari sisi produksi.',
    'https://gresikkab.bps.go.id/en/pressrelease/2026/03/02/878/ekonomi-kabupaten-gresik-tahun-2025-tumbuh-4-91-persen.html',
    4.91, 202004.47, 125125.85, 52.58),
  ('ekonomi-gresik-2024', 'Pertumbuhan Ekonomi Kabupaten Gresik Tahun 2024', 2024, DATE '2025-03-03',
    'Ekonomi Gresik tumbuh 4,79% dibandingkan 2023. Industri pengolahan menyumbang 51,25% terhadap PDRB dari sisi produksi.',
    'https://gresikkab.bps.go.id/en/pressrelease/2025/03/03/843/economic-growth-2024.html',
    4.79, 188604.51, 119274.42, 51.25)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.indicators (code, name, area_name, unit)
VALUES ('pertumbuhan-ekonomi-gresik', 'Pertumbuhan Ekonomi', 'Kabupaten Gresik', 'persen')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.indicator_values (indicator_code, reference_year, value, source_title, source_url, published_on)
SELECT 'pertumbuhan-ekonomi-gresik', v.tahun, v.nilai, v.judul, s.url, v.terbit
FROM (VALUES
  (2020, -3.68, 'RKPD Kabupaten Gresik Tahun 2026, Tabel 2.54 (sumber data: BPS Kabupaten Gresik)', NULL::date),
  (2021, 3.79, 'RKPD Kabupaten Gresik Tahun 2026, Tabel 2.54 (sumber data: BPS Kabupaten Gresik)', NULL),
  (2022, 7.38, 'RKPD Kabupaten Gresik Tahun 2026, Tabel 2.54 (sumber data: BPS Kabupaten Gresik)', NULL),
  (2023, 4.62, 'RKPD Kabupaten Gresik Tahun 2026, Tabel 2.54 (sumber data: BPS Kabupaten Gresik)', NULL)
) AS v(tahun, nilai, judul, terbit)
CROSS JOIN (VALUES ('https://ppid.gresikkab.go.id/storage/files/3/2026/rkpd_dan_lampiran/Utama_Peraturan_Bupati_Gresik_Nomor_66_Tahun_2025_tentang_Rencana_Kerja_Pemerintah_Daerah_Kabupaten_Gresik_Tahun_2026.pdf')) AS s(url)
UNION ALL
SELECT 'pertumbuhan-ekonomi-gresik', 2024, 4.79, 'Pertumbuhan Ekonomi 2024',
  'https://gresikkab.bps.go.id/id/infographic?id=61', DATE '2025-03-03'
ON CONFLICT (indicator_code, reference_year) DO NOTHING;

COMMIT;
