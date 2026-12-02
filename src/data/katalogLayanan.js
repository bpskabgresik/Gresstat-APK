export const profilBpsUrl = 'https://ppid.bps.go.id/app/konten/3525/Profil-BPS.html';
export const statifyUrl = 'https://statify.3525.web.id/';

export const kategoriLayanan = ['Semua', 'Data & Rilis', 'Konsultasi', 'Portal', 'Kelembagaan'];

export const katalogLayanan = [
  { id: 'tentang', panel: 'profil', label: 'Tentang BPS', category: 'Kelembagaan', description: 'Profil BPS Kabupaten Gresik dari portal PPID.' },
  { id: 'website', label: 'Website BPS', category: 'Portal', description: 'Kunjungi situs BPS Kabupaten Gresik untuk mencari statistik, berita, dan publikasi.', url: 'https://gresikkab.bps.go.id/id' },
  { id: 'tabel', homeUrl: 'https://gresikkab.bps.go.id/id/statistics-table?subject=536', label: 'Tabel Statistik', category: 'Data & Rilis', description: 'Telusuri tabel menurut rumpun sektor dan buka contoh deret data PDRB Kabupaten Gresik.', route: 'TabelStatistik' },
  { id: 'ppid', label: 'PPID', category: 'Kelembagaan', description: 'Akses informasi publik serta kanal permohonan informasi dan pengaduan di lingkungan BPS.', url: 'https://ppid.bps.go.id/app/konten/3525/Layanan-BPS.html' },
  { id: 'konsultasi', label: 'Konsultasi Statistik', category: 'Konsultasi', description: 'Siapkan pertanyaan tentang indikator, kebutuhan data, atau metode pengolahan untuk layanan PST Gresik.', route: 'KonsultasiPst' },
  { id: 'data-strategis', label: 'Data Strategis', category: 'Data & Rilis', description: 'Lihat indikator prioritas seperti PDRB, jumlah penduduk, dan IPM dalam satu daftar.', route: 'Data Strategis' },
  { id: 'publikasi', label: 'Publikasi BPS', category: 'Data & Rilis', description: 'Telusuri buku statistik, katalog, dan dokumen PDF BPS Kabupaten Gresik.', route: 'Publikasi' },
  { id: 'brs', label: 'Berita Statistik (BRS)', category: 'Data & Rilis', description: 'Baca ringkasan indikator dari rilis statistik resmi BPS Kabupaten Gresik.', route: 'DetailBrs', params: { releaseId: 'brs-pertumbuhan-ekonomi' } },
  { id: 'romantik', label: 'Romantik', category: 'Portal', description: 'Layanan rekomendasi kegiatan statistik sektoral.', url: 'https://romantik.web.bps.go.id/' },
  { id: 'indah', label: 'INDAH', category: 'Portal', description: 'Rujukan untuk standar data dan metadata kegiatan statistik.', url: 'https://indah.bps.go.id/' },
  { id: 'silastik', icon: 'sipotik', label: 'SILASTIK', category: 'Portal', description: 'Akses Sistem Informasi Layanan Statistik BPS.', url: 'https://silastik.bps.go.id/v3/index.php/site/login/' },
  { id: 'statify', panel: 'agenda', label: 'STATIFY', category: 'Data & Rilis', description: 'Agenda program kerja dan webinar mendatang.' },
  { id: 'mitra', label: 'Manajemen Mitra', category: 'Portal', description: 'Cari informasi rekrutmen dan penugasan mitra statistik melalui SOBAT BPS.', url: 'https://mitra.bps.go.id/' },
  { id: 'magang', label: 'Informasi Magang', category: 'Kelembagaan', description: 'Buka portal magang BPS Kabupaten Gresik.', url: 'https://magang.3525.web.id/dashboard' },
  { id: 'antrian', label: 'Antrean Online', category: 'Konsultasi', description: 'Informasi untuk merencanakan kunjungan ke Pelayanan Statistik Terpadu.' },
  { id: 'pengaduan', label: 'Pengaduan', category: 'Konsultasi', description: 'Kanal pelaporan pelanggaran (WBS) BPS Kabupaten Gresik.', url: 'https://3525.my.id/wbs/' },
  { id: 'skm', label: 'SKM', category: 'Konsultasi', description: 'Akses layanan dan Survei Kepuasan Masyarakat melalui portal PST BPS.', url: 'https://pst.bps.go.id/' },
  { id: 'infografis', homeUrl: 'https://gresikkab.bps.go.id/id/infographic', label: 'Infografis', category: 'Data & Rilis', description: 'Temukan galeri ringkasan visual statistik di tab Publikasi.', route: 'Publikasi' },
  { id: 'simasnor', icon: 'lainnya', label: 'Simasnor', category: 'Kelembagaan', description: 'Buka portal Simasnor BPS Kabupaten Gresik.', url: 'https://3525.my.id/simasnor_v2/' },
];

export const layananBeranda = ['tentang', 'website', 'tabel', 'ppid', 'infografis']
  .map((id) => katalogLayanan.find((item) => item.id === id));
