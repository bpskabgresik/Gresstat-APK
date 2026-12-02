BEGIN;

CREATE TABLE IF NOT EXISTS public.indikator_strategis_bps (
  kode text NOT NULL CHECK (kode IN ('ekonomi', 'penduduk', 'ipm', 'inflasi')),
  periode date NOT NULL,
  nilai numeric NOT NULL,
  url_sumber text NOT NULL CHECK (url_sumber ~ '^https://(gresikkab[.]bps[.]go[.]id|infopublik[.]id)/'),
  infografis_id text,
  PRIMARY KEY (kode, periode),
  CHECK (date_part('day', periode) = 1),
  CHECK (kode = 'inflasi' OR date_part('month', periode) = 1)
);

ALTER TABLE public.indikator_strategis_bps ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.indikator_strategis_bps FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.indikator_strategis_bps TO anon, authenticated;
DROP POLICY IF EXISTS indikator_strategis_baca_publik ON public.indikator_strategis_bps;
CREATE POLICY indikator_strategis_baca_publik ON public.indikator_strategis_bps
  FOR SELECT TO anon, authenticated USING (true);

CREATE OR REPLACE VIEW public.indikator_strategis_terkini
WITH (security_invoker = true) AS
SELECT DISTINCT ON (kode) kode, periode, nilai, url_sumber, infografis_id
FROM public.indikator_strategis_bps
ORDER BY kode, periode DESC;

REVOKE ALL ON public.indikator_strategis_terkini FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.indikator_strategis_terkini TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.sinkron_indikator_bps(data_bps jsonb)
RETURNS void
LANGUAGE sql
SET search_path = ''
AS $$
  INSERT INTO public.indikator_strategis_bps AS existing (kode, periode, nilai, url_sumber)
  SELECT b.kode, b.periode, b.nilai, b.url_sumber
  FROM jsonb_to_recordset(data_bps) AS b(kode text, periode date, nilai numeric, url_sumber text)
  ON CONFLICT (kode, periode) DO UPDATE
    SET nilai = EXCLUDED.nilai,
        url_sumber = CASE WHEN existing.nilai = EXCLUDED.nilai
          THEN existing.url_sumber ELSE EXCLUDED.url_sumber END,
        infografis_id = CASE WHEN existing.nilai = EXCLUDED.nilai
          THEN existing.infografis_id ELSE NULL END;
$$;

REVOKE ALL ON FUNCTION public.sinkron_indikator_bps(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sinkron_indikator_bps(jsonb) TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.indikator_strategis_bps TO service_role;

UPDATE public.infografis_bps AS i
SET url_sumber = sumber.url
FROM (VALUES
  ('pertumbuhan-ekonomi-gresik-2025', 'https://gresikkab.bps.go.id/id/infographic?id=87'),
  ('ipm-gresik-2025', 'https://gresikkab.bps.go.id/id/infographic?id=79')
) AS sumber(id, url)
WHERE i.id = sumber.id;

INSERT INTO public.indikator_strategis_bps (kode, periode, nilai, url_sumber, infografis_id)
VALUES
  ('ekonomi', DATE '2025-01-01', 4.91,
    'https://gresikkab.bps.go.id/id/infographic?id=87', 'pertumbuhan-ekonomi-gresik-2025'),
  ('penduduk', DATE '2024-01-01', 1327497,
    'https://gresikkab.bps.go.id/id/statistics-table/3/V1ZSbFRUY3lTbFpEYTNsVWNGcDZjek53YkhsNFFUMDkjMw%3D%3D/population--population-growth-rate--percentage-distribution-of-population--population-density--and-population-sex-ratio-by-district-in-gresik-regency--2024.html?year=2024', NULL),
  ('ipm', DATE '2025-01-01', 79.69,
    'https://gresikkab.bps.go.id/id/pressrelease/2025/12/01/861/ipm-kabupaten-gresik-tahun-2025-mencapai-79-69-atau-meningkat-sebesar-0-96-persen-dibandingkan-tahun-2024.html', 'ipm-gresik-2025'),
  ('inflasi', DATE '2026-10-01', 3.07,
    'https://infopublik.id/kategori/nusantara/995717/bps-catat-inflasi-gresik-oktober-2026-capai-307-persen-ini-kelompok-pengeluaran-yang-naik', NULL)
ON CONFLICT (kode, periode) DO NOTHING;

COMMIT;

SELECT kode, periode, nilai, infografis_id
FROM public.indikator_strategis_terkini
ORDER BY kode;
