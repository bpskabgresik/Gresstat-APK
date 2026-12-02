-- Daftar Berita Resmi Statistik (BRS) BPS Kabupaten Gresik dari WebAPI BPS
-- (model pressrelease, domain 3525). Diisi oleh scripts/sinkron-brs-bps.mjs lewat RPC.
-- Angka PDRB untuk BRS ekonomi tetap disimpan di public.brs_bps dan digabung di aplikasi
-- berdasarkan tanggal rilis.
BEGIN;

CREATE TABLE IF NOT EXISTS public.rilis_brs (
  brs_id bigint PRIMARY KEY CHECK (brs_id > 0),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  subjek_id integer NOT NULL,
  subjek text NOT NULL,
  kategori text,
  ringkasan text NOT NULL DEFAULT '',
  tanggal_rilis date NOT NULL,
  diperbarui timestamptz,
  url_pdf text NOT NULL CHECK (url_pdf ~ '^https://webapi[.]bps[.]go[.]id/download[.]php[?]f=[A-Za-z0-9_-]+$'),
  ukuran_mb numeric CHECK (ukuran_mb IS NULL OR ukuran_mb >= 0),
  url_sampul text CHECK (url_sampul IS NULL OR url_sampul ~ '^https://webapi[.]bps[.]go[.]id/cover[.]php[?]f=[A-Za-z0-9_-]+$'),
  disinkron timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS rilis_brs_tanggal_idx ON public.rilis_brs (tanggal_rilis DESC, brs_id DESC);

ALTER TABLE public.rilis_brs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rilis_brs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.rilis_brs TO anon, authenticated;
DROP POLICY IF EXISTS rilis_brs_baca_publik ON public.rilis_brs;
CREATE POLICY rilis_brs_baca_publik ON public.rilis_brs
  FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE FUNCTION public.sinkron_rilis_brs(data_brs jsonb)
RETURNS integer
LANGUAGE sql
SET search_path = ''
AS $$
  WITH masuk AS (
    INSERT INTO public.rilis_brs AS lama
      (brs_id, judul, subjek_id, subjek, kategori, ringkasan, tanggal_rilis, diperbarui, url_pdf, ukuran_mb, url_sampul)
    SELECT b.brs_id, b.judul, b.subjek_id, b.subjek, b.kategori, coalesce(b.ringkasan, ''),
      b.tanggal_rilis, b.diperbarui, b.url_pdf, b.ukuran_mb, b.url_sampul
    FROM jsonb_to_recordset(data_brs) AS b(
      brs_id bigint, judul text, subjek_id integer, subjek text, kategori text, ringkasan text,
      tanggal_rilis date, diperbarui timestamptz, url_pdf text, ukuran_mb numeric, url_sampul text)
    ON CONFLICT (brs_id) DO UPDATE SET
      judul = EXCLUDED.judul,
      subjek_id = EXCLUDED.subjek_id,
      subjek = EXCLUDED.subjek,
      kategori = EXCLUDED.kategori,
      ringkasan = EXCLUDED.ringkasan,
      tanggal_rilis = EXCLUDED.tanggal_rilis,
      diperbarui = EXCLUDED.diperbarui,
      url_pdf = EXCLUDED.url_pdf,
      ukuran_mb = EXCLUDED.ukuran_mb,
      url_sampul = EXCLUDED.url_sampul,
      disinkron = now()
    RETURNING 1
  )
  SELECT count(*)::integer FROM masuk;
$$;

REVOKE ALL ON FUNCTION public.sinkron_rilis_brs(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sinkron_rilis_brs(jsonb) TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.rilis_brs TO service_role;

COMMIT;

SELECT count(*) AS jumlah_brs, max(tanggal_rilis) AS rilis_terbaru FROM public.rilis_brs;
