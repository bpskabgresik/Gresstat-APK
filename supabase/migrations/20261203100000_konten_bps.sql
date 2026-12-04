-- Konten BPS Kabupaten Gresik dari WebAPI BPS (domain 3525), diisi oleh:
--   scripts/sinkron-konten-bps.mjs → rilis_berita, rilis_publikasi, rilis_infografis
--   scripts/sinkron-tabel-bps.mjs  → tabel_statistik
-- Skrip menulis lewat REST (upsert) memakai secret key (service_role). Aplikasi hanya membaca.
BEGIN;

CREATE TABLE IF NOT EXISTS public.rilis_berita (
  news_id integer PRIMARY KEY CHECK (news_id > 0),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  kategori text NOT NULL DEFAULT 'Berita',
  isi text NOT NULL DEFAULT '',
  tanggal_rilis date NOT NULL,
  url_gambar text CHECK (url_gambar IS NULL OR url_gambar ~ '^https://webapi[.]bps[.]go[.]id/'),
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/id/news/'),
  disinkron timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rilis_publikasi (
  pub_id text PRIMARY KEY CHECK (pub_id ~ '^[0-9a-f]{24}$'),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  nomor_katalog text,
  issn text,
  ringkasan text NOT NULL DEFAULT '',
  tanggal_rilis date NOT NULL,
  diperbarui timestamptz,
  url_sampul text CHECK (url_sampul IS NULL OR url_sampul ~ '^https://webapi[.]bps[.]go[.]id/'),
  url_pdf text CHECK (url_pdf IS NULL OR url_pdf ~ '^https://webapi[.]bps[.]go[.]id/'),
  ukuran_mb numeric CHECK (ukuran_mb IS NULL OR ukuran_mb >= 0),
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/id/publication/'),
  disinkron timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rilis_infografis (
  inf_id integer PRIMARY KEY CHECK (inf_id > 0),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  ringkasan text NOT NULL DEFAULT '',
  kategori integer,
  tanggal_rilis date, -- infografis lama di WebAPI tidak bertanggal
  url_gambar text CHECK (url_gambar IS NULL OR url_gambar ~ '^https://webapi[.]bps[.]go[.]id/'),
  url_unduh text CHECK (url_unduh IS NULL OR url_unduh ~ '^https://webapi[.]bps[.]go[.]id/'),
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/id/infographic'),
  disinkron timestamptz NOT NULL DEFAULT now()
);

-- Tabel dinamis BPS. `data` menyimpan dimensi dan nilai apa adanya dari WebAPI untuk tahun terbaru:
-- { "labelvervar": text, "vervar": [[val,label]], "turvar": [...], "tahun": [...], "turtahun": [...],
--   "nilai": { "<vervar><var><turvar><tahun><turtahun>": number } }
CREATE TABLE IF NOT EXISTS public.tabel_statistik (
  var_id integer PRIMARY KEY CHECK (var_id > 0),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  subjek_id integer,
  subjek text NOT NULL DEFAULT 'Lainnya',
  rumpun_id smallint NOT NULL DEFAULT 0,
  rumpun text NOT NULL DEFAULT 'Lainnya',
  satuan text,
  definisi text,
  catatan text,
  tahun_tersedia integer[] NOT NULL DEFAULT '{}',
  data jsonb NOT NULL,
  diperbarui_bps timestamptz,
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/id/statistics-table/'),
  disinkron timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rilis_berita_tanggal_idx ON public.rilis_berita (tanggal_rilis DESC, news_id DESC);
CREATE INDEX IF NOT EXISTS rilis_publikasi_tanggal_idx ON public.rilis_publikasi (tanggal_rilis DESC);
CREATE INDEX IF NOT EXISTS rilis_infografis_tanggal_idx ON public.rilis_infografis (tanggal_rilis DESC NULLS LAST, inf_id DESC);
CREATE INDEX IF NOT EXISTS tabel_statistik_rumpun_idx ON public.tabel_statistik (rumpun_id, subjek, var_id);

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['rilis_berita', 'rilis_publikasi', 'rilis_infografis', 'tabel_statistik'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE ON TABLE public.%I TO service_role', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_baca_publik', t);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO anon, authenticated USING (true)', t || '_baca_publik', t);
  END LOOP;
END;
$$;

COMMIT;
