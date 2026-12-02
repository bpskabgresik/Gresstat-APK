BEGIN;

CREATE TABLE IF NOT EXISTS public.berita_bps (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  judul text NOT NULL CHECK (btrim(judul) <> ''),
  kategori text NOT NULL CHECK (kategori IN ('Kegiatan', 'Pengumuman', 'Siaran Langsung')),
  tanggal_rilis date NOT NULL,
  ringkasan text NOT NULL CHECK (btrim(ringkasan) <> ''),
  url_sumber text NOT NULL CHECK (
    url_sumber ~ '^https://gresikkab[.]bps[.]go[.]id/id/news/[0-9]{4}/[0-9]{2}/[0-9]{2}/[0-9]+/[^/?#]+[.]html$'
  )
);

ALTER TABLE public.berita_bps ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.berita_bps FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.berita_bps TO anon, authenticated;

DROP POLICY IF EXISTS berita_bps_public_read ON public.berita_bps;
CREATE POLICY berita_bps_public_read ON public.berita_bps
  FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.berita_bps (id, judul, kategori, tanggal_rilis, ringkasan, url_sumber)
VALUES
  (
    'pelepasan-petugas-se2026-gresik',
    'Sekda Gresik Lepas 1.095 Petugas Sensus Ekonomi 2026',
    'Kegiatan',
    DATE '2026-06-14',
    'Sekretaris Daerah Kabupaten Gresik melepas 1.095 petugas Sensus Ekonomi yang dijadwalkan mendata seluruh wilayah Gresik pada 15 Juni hingga 31 Agustus 2026.',
    'https://gresikkab.bps.go.id/id/news/2026/06/14/135/sekda-gresik-lepas-1.095-petugas-sensus-ekonomi-2026.html'
  ),
  (
    'sensus-ekonomi-2026-program-biru',
    'BPS Gresik Bahas Sensus Ekonomi 2026 di Program BIRU',
    'Siaran Langsung',
    DATE '2026-04-30',
    'BPS Kabupaten Gresik menjelaskan peran data ekonomi daerah dan pentingnya partisipasi warga dalam Sensus Ekonomi 2026 melalui siaran Suara Gresik.',
    'https://gresikkab.bps.go.id/id/news/2026/04/30/123/bps-kabupaten-gresik-bedah-pentingnya-sensus-ekonomi-2026-dalam-program-biru.html'
  )
ON CONFLICT (id) DO NOTHING;

COMMIT;

SELECT id, kategori, tanggal_rilis
FROM public.berita_bps
ORDER BY tanggal_rilis DESC, id DESC;
