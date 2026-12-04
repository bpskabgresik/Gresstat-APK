import { getSupabaseConfig } from '../config/api.config';

// Sumber utama: public.rilis_publikasi (WebAPI BPS, scripts/sinkron-konten-bps.mjs).
// Cadangan: public.publikasi_bps (diisi manual) bila tabel WebAPI belum ada/kosong.
const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const webPattern = /^https:\/\/gresikkab\.bps\.go\.id\/(?:id|en)\/publication\//;
const assetPattern = /^https:\/\/webapi\.bps\.go\.id\//;
const PESAN = 'Periksa URL dan publishable key Supabase di .env.local.';

export function isNomorPublikasi(value) {
  return typeof value === 'string' && /^\d{5}\.\d{5}$/.test(value);
}

export function isIdPublikasi(value) {
  return typeof value === 'string' && /^[0-9a-f]{24}$/.test(value);
}

// Subjek dari nomor katalog BPS. Seri umum 11xx–13xx (Dalam Angka, Statistik Daerah, laporan) tidak
// diberi subjek agar filter tidak dibanjiri ±500 buku "Kecamatan … Dalam Angka"; tetap tampil di Semua Subjek.
function subjectsFor(catalog) {
  const prefix = /^\d{4}/.test(catalog ?? '') ? catalog.slice(0, 4) : '';
  if (prefix === '1305') return ['Ekonomi']; // Direktori industri
  const digit = prefix[0];
  if (digit === '2') return ['Kependudukan'];
  if (digit === '3' || digit === '4') return ['Sosial'];
  if (/[5-9]/.test(digit ?? '')) return ['Ekonomi'];
  return [];
}

function parseDate(value) {
  const date = new Date(value + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && Number.isFinite(date.getTime()) ? date : null;
}

function mapApi(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (!isIdPublikasi(row?.pub_id) || !row.judul || !date || !webPattern.test(row.url_sumber ?? '')) return null;
  return {
    id: row.pub_id,
    publicationNumber: null,
    title: row.judul,
    catalog: row.nomor_katalog,
    issn: row.issn,
    date: dateFormat.format(date),
    sortDate: row.tanggal_rilis,
    year: date.getUTCFullYear(),
    size: Number.isFinite(row.ukuran_mb) ? numberFormat.format(row.ukuran_mb) + ' MB' : 'PDF',
    subjects: subjectsFor(row.nomor_katalog),
    summary: row.ringkasan || 'Ringkasan belum tersedia di WebAPI BPS.',
    url: row.url_sumber,
    pdfUrl: assetPattern.test(row.url_pdf ?? '') ? row.url_pdf : null,
    image: assetPattern.test(row.url_sampul ?? '') ? { uri: row.url_sampul } : null,
  };
}

function mapLegacy(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (!isNomorPublikasi(row?.nomor_publikasi) || !row.judul || !row.nomor_katalog || !date ||
      !Number.isFinite(row.ukuran_mb) || !webPattern.test(row.url_sumber ?? '')) return null;
  return {
    id: row.nomor_publikasi,
    publicationNumber: row.nomor_publikasi,
    title: row.judul,
    catalog: row.nomor_katalog,
    issn: null,
    date: dateFormat.format(date),
    sortDate: row.tanggal_rilis,
    year: date.getUTCFullYear(),
    size: numberFormat.format(row.ukuran_mb) + ' MB',
    subjects: subjectsFor(row.nomor_katalog),
    summary: row.ringkasan,
    url: row.url_sumber,
    pdfUrl: null,
    image: null,
  };
}

export async function getPublikasiBps({ bookId, signal } = {}) {
  const { url: projectUrl, headers } = getSupabaseConfig(PESAN);
  async function read(path) {
    const response = await fetch(projectUrl + '/rest/v1/' + path, { headers, signal });
    if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
    return rows;
  }
  const apiCols = 'select=pub_id,judul,nomor_katalog,issn,ringkasan,tanggal_rilis,url_sampul,url_pdf,ukuran_mb,url_sumber';
  const legacyCols = 'select=nomor_publikasi,judul,nomor_katalog,tanggal_rilis,ukuran_mb,ringkasan,url_sumber';

  if (isIdPublikasi(bookId)) return (await read('rilis_publikasi?' + apiCols + '&pub_id=eq.' + bookId)).map(mapApi).filter(Boolean);
  if (isNomorPublikasi(bookId)) return (await read('publikasi_bps?' + legacyCols + '&nomor_publikasi=eq.' + bookId)).map(mapLegacy).filter(Boolean);

  const [api, legacy] = await Promise.allSettled([
    read('rilis_publikasi?' + apiCols + '&order=tanggal_rilis.desc,pub_id.desc&limit=1000'),
    read('publikasi_bps?' + legacyCols + '&order=tanggal_rilis.desc,nomor_publikasi.desc'),
  ]);
  if (api.status === 'rejected' && legacy.status === 'rejected') throw api.reason;
  const fromApi = (api.value ?? []).map(mapApi).filter(Boolean);
  const titles = new Set(fromApi.map((item) => item.title.toLowerCase()));
  const fromLegacy = (legacy.value ?? []).map(mapLegacy).filter((item) => item && !titles.has(item.title.toLowerCase()));
  return [...fromApi, ...fromLegacy].sort((a, b) => b.sortDate.localeCompare(a.sortDate));
}
