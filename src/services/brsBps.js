import { getSupabaseConfig } from '../config/api.config';

// Sumber daftar BRS: public.rilis_brs, diisi dari WebAPI BPS oleh scripts/sinkron-brs-bps.mjs.
// Angka PDRB BRS ekonomi: public.brs_bps (diisi manual), digabung berdasarkan tanggal rilis.
const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const sizeFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const pdfPattern = /^https:\/\/webapi\.bps\.go\.id\/download\.php\?f=[A-Za-z0-9_-]+$/;
const coverPattern = /^https:\/\/webapi\.bps\.go\.id\/cover\.php\?f=[A-Za-z0-9_-]+$/;
const pagePattern = /^https:\/\/gresikkab\.bps\.go\.id\/(?:id|en)\/pressrelease\//;
const economyKey = /^ekonomi-gresik-(\d{4})$/;

// subj_id WebAPI BPS → filter subjek di tab Publikasi.
const subjectsById = {
  1: ['Ekonomi'], // Indeks Harga Konsumen
  3: ['Ekonomi'], // Pariwisata
  10: ['Ekonomi'], // Pertumbuhan Ekonomi
  5: ['Sosial'], // Kemiskinan
  12: ['Sosial'], // IPM
  72: ['Sosial'], // Indeks Ketimpangan Gender
  13: ['Kependudukan', 'Sosial'], // Ketenagakerjaan
};

function subjectsFor(row) {
  if (subjectsById[row.subjek_id]) return subjectsById[row.subjek_id];
  const text = (row.subjek + ' ' + (row.kategori ?? '')).toLowerCase();
  if (/penduduk|tenaga kerja|migrasi/.test(text)) return ['Kependudukan'];
  if (/harga|ekonomi|pdrb|industri|perdagangan|pariwisata|pertanian|ekspor|impor|transportasi/.test(text)) return ['Ekonomi'];
  return ['Sosial'];
}

const metrics = [
  { field: 'pdrbAdhk', label: 'PDRB ADHK 2010', unit: 'Miliar rupiah' },
  { field: 'growth', label: 'Pertumbuhan ekonomi', unit: 'Dibanding tahun sebelumnya' },
  { field: 'manufacturing', label: 'Kontribusi industri pengolahan', unit: 'Pangsa PDRB' },
];

export function formatBrsNumber(value, suffix = '') {
  return Number.isFinite(value) ? decimal.format(value) + suffix : '—';
}

function parseDate(value) {
  const date = new Date(value + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && Number.isFinite(date.getTime()) ? date : null;
}

// Baris brs_bps → angka PDRB. null bila baris tidak valid (dilewati, tidak menggagalkan daftar).
function mapMetrics(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (typeof row?.id !== 'string' || !row.id || typeof row.judul !== 'string' ||
      !Number.isInteger(row.tahun_data) || !date || typeof row.url_sumber !== 'string' ||
      !pagePattern.test(row.url_sumber)) {
    return null;
  }
  return {
    key: row.id,
    releaseDate: row.tanggal_rilis,
    title: row.judul,
    summary: typeof row.ringkasan === 'string' ? row.ringkasan : '',
    url: row.url_sumber,
    date,
    dataYear: row.tahun_data,
    nominal: row.pdrb_adhb_miliar,
    pdrbAdhk: row.pdrb_adhk_miliar,
    growth: row.pertumbuhan_persen,
    manufacturing: row.pangsa_industri_pengolahan_persen,
  };
}

function withMetrics(release, metric) {
  if (!metric) return release;
  return {
    ...release,
    metricsKey: metric.key,
    dataYear: metric.dataYear,
    subjects: release.subjects.includes('Ekonomi') ? release.subjects : [...release.subjects, 'Ekonomi'],
    nominal: metric.nominal,
    pdrbAdhk: metric.pdrbAdhk,
    growth: metric.growth,
    manufacturing: metric.manufacturing,
  };
}

// Baris rilis_brs (dari WebAPI BPS) → rilis untuk layar.
function mapApiRelease(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (!Number.isSafeInteger(row?.brs_id) || typeof row.judul !== 'string' || !row.judul.trim() ||
      typeof row.subjek !== 'string' || !date || !pdfPattern.test(row.url_pdf ?? '')) {
    return null;
  }
  return {
    id: String(row.brs_id),
    source: 'api',
    title: row.judul,
    subject: row.subjek,
    subjects: subjectsFor(row),
    dataYear: null,
    year: date.getUTCFullYear(),
    date: dateFormat.format(date),
    releaseDate: row.tanggal_rilis,
    summary: typeof row.ringkasan === 'string' ? row.ringkasan : '',
    url: row.url_pdf,
    size: Number.isFinite(row.ukuran_mb) ? sizeFormat.format(row.ukuran_mb) + ' MB' : null,
    coverUrl: coverPattern.test(row.url_sampul ?? '') ? row.url_sampul : null,
    metricsKey: null,
  };
}

// Baris brs_bps tanpa pasangan di WebAPI (mis. rilis lama di luar arsip API) tetap ditampilkan.
function legacyRelease(metric) {
  return withMetrics({
    id: metric.key,
    source: 'manual',
    title: metric.title,
    subject: 'Pertumbuhan Ekonomi',
    subjects: ['Ekonomi'],
    dataYear: metric.dataYear,
    year: metric.date.getUTCFullYear(),
    date: dateFormat.format(metric.date),
    releaseDate: metric.releaseDate,
    summary: metric.summary,
    url: metric.url,
    size: null,
    coverUrl: null,
    metricsKey: null,
  }, metric);
}

// releaseId khusus: 'terbaru' = BRS terbaru apa pun; 'brs-pertumbuhan-ekonomi' (tautan lama) = BRS
// ekonomi terbaru yang punya angka PDRB. `releases` sudah urut dari rilis terbaru.
export function findBrsRelease(releases, releaseId) {
  if (releaseId === 'terbaru') return releases[0];
  if (releaseId === 'brs-pertumbuhan-ekonomi') {
    return releases.find((release) => economyKey.test(release.metricsKey ?? ''));
  }
  return releases.find((release) => release.id === releaseId || (releaseId && release.metricsKey === releaseId));
}

export function compareBrs(release, releases) {
  const previous = economyKey.test(release.metricsKey ?? '')
    ? releases.find((entry) => entry.metricsKey === 'ekonomi-gresik-' + (release.dataYear - 1))
    : undefined;

  const rows = metrics
    .filter(({ field }) => Number.isFinite(release[field]) || Number.isFinite(previous?.[field]))
    .map(({ field, label, unit }) => {
      const suffix = field === 'pdrbAdhk' ? '' : '%';
      return {
        label,
        unit,
        current: formatBrsNumber(release[field], suffix),
        previous: formatBrsNumber(previous?.[field], suffix),
      };
    });

  return { rows, previous };
}

export async function getBrsBps({ signal } = {}) {
  const { url: projectUrl, headers } = getSupabaseConfig('Periksa URL dan publishable key Supabase di .env.local.');

  async function read(path) {
    const response = await fetch(projectUrl + '/rest/v1/' + path, { headers, signal });
    if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
    return rows;
  }

  const [api, manual] = await Promise.allSettled([
    read('rilis_brs?select=brs_id,judul,subjek_id,subjek,kategori,ringkasan,tanggal_rilis,url_pdf,ukuran_mb,url_sampul' +
      '&order=tanggal_rilis.desc,brs_id.desc&limit=500'),
    read('brs_bps?select=id,judul,tahun_data,tanggal_rilis,ringkasan,url_sumber,pertumbuhan_persen,' +
      'pdrb_adhb_miliar,pdrb_adhk_miliar,pangsa_industri_pengolahan_persen&order=tanggal_rilis.desc,id.desc'),
  ]);
  // rilis_brs boleh belum ada (migrasi belum dijalankan): tetap tampilkan data brs_bps.
  if (api.status === 'rejected' && manual.status === 'rejected') throw api.reason;

  const metricList = (manual.value ?? []).map(mapMetrics).filter(Boolean);
  const unmatched = new Map(metricList.map((metric) => [metric.key, metric]));
  const releases = (api.value ?? []).map(mapApiRelease).filter(Boolean).map((release) => {
    // BRS ekonomi di WebAPI dicocokkan ke baris brs_bps lewat tanggal rilis yang sama.
    const metric = release.subjects.includes('Ekonomi')
      ? metricList.find((entry) => unmatched.has(entry.key) && entry.releaseDate === release.releaseDate)
      : undefined;
    if (metric) unmatched.delete(metric.key);
    return withMetrics(release, metric);
  });

  return [...releases, ...[...unmatched.values()].map(legacyRelease)]
    .sort((a, b) => b.releaseDate.localeCompare(a.releaseDate) || b.id.localeCompare(a.id));
}
