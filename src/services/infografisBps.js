import { SUPABASE, getSupabaseConfig } from '../config/api.config';

// Sumber utama: public.rilis_infografis (WebAPI BPS, scripts/sinkron-konten-bps.mjs).
// Cadangan/tambahan: public.infografis_bps (diisi manual; dipakai tautan indikator strategis).
const sourcePattern = /^https:\/\/gresikkab\.bps\.go\.id\/(?:id|en)\/(?:infographic(?:[/?#]|$)|pressrelease\/)/;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const PESAN = 'Periksa URL dan publishable key Supabase di .env.local.';

function getImageUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;

    const isBps = url.hostname === 'bps.go.id' || url.hostname.endsWith('.bps.go.id');
    const isPublicStorage = SUPABASE.URL && url.origin === new URL(SUPABASE.URL).origin &&
      url.pathname.startsWith('/storage/v1/object/public/');
    return isBps || isPublicStorage ? url.href : null;
  } catch {
    return null;
  }
}

function parseDate(value) {
  const date = new Date(value + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && Number.isFinite(date.getTime()) ? date : null;
}

// WebAPI tidak memberi topik yang terbaca; tebak dari judul untuk filter subjek.
function topikDari(judul) {
  const text = judul.toLowerCase();
  if (/penduduk|sensus penduduk|demograf|tenaga kerja|angkatan kerja/.test(text)) return 'Kependudukan';
  if (/ipm|pembangunan manusia|kemiskinan|miskin|pendidikan|kesehatan|gender|ketimpangan|sosial/.test(text)) return 'Sosial';
  if (/inflasi|ihk|harga|ekonomi|pdrb|tpk|hotel|pariwisata|industri|pertanian|padi|usaha|ekspor|impor|st20|se20/.test(text)) return 'Ekonomi';
  return 'Statistik';
}

function mapApi(row) {
  if (!Number.isSafeInteger(row?.inf_id) || typeof row.judul !== 'string' || !sourcePattern.test(row.url_sumber ?? '')) return null;
  const date = parseDate(row.tanggal_rilis);
  const topik = topikDari(row.judul);
  return {
    id: String(row.inf_id),
    title: row.judul,
    subjects: [topik],
    tag: topik,
    dataYear: date ? date.getUTCFullYear() : '—',
    releaseYear: date ? date.getUTCFullYear() : 't.t.',
    date: date ? dateFormat.format(date) : 'Tanpa tanggal',
    sortDate: row.tanggal_rilis ?? '',
    summary: row.ringkasan || '',
    url: row.url_sumber,
    imageUrl: getImageUrl(row.url_gambar),
    downloadUrl: getImageUrl(row.url_unduh),
  };
}

function mapLegacy(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (typeof row?.id !== 'string' || !idPattern.test(row.id) || !row.judul || !row.topik ||
      !Number.isInteger(row.tahun_data) || !date || typeof row.ringkasan !== 'string' ||
      !sourcePattern.test(row.url_sumber ?? '')) {
    return null;
  }
  return {
    id: row.id,
    title: row.judul,
    subjects: [row.topik],
    tag: row.topik,
    dataYear: row.tahun_data,
    releaseYear: date.getUTCFullYear(),
    date: dateFormat.format(date),
    sortDate: row.tanggal_rilis,
    summary: row.ringkasan,
    url: row.url_sumber,
    imageUrl: getImageUrl(row.url_gambar),
    downloadUrl: null,
  };
}

export async function getInfografisBps({ bookId, signal } = {}) {
  const { url: projectUrl, headers } = getSupabaseConfig(PESAN);
  async function read(path) {
    const response = await fetch(projectUrl + '/rest/v1/' + path, { headers, signal });
    if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
    return rows;
  }
  const apiCols = 'select=inf_id,judul,ringkasan,tanggal_rilis,url_gambar,url_unduh,url_sumber';
  const legacyCols = 'select=id,judul,topik,tahun_data,tanggal_rilis,ringkasan,url_sumber,url_gambar';

  if (bookId !== undefined) {
    if (typeof bookId !== 'string') return [];
    if (/^\d+$/.test(bookId)) return (await read('rilis_infografis?' + apiCols + '&inf_id=eq.' + bookId)).map(mapApi).filter(Boolean);
    if (!idPattern.test(bookId)) return [];
    return (await read('infografis_bps?' + legacyCols + '&id=eq.' + bookId)).map(mapLegacy).filter(Boolean);
  }

  const [api, legacy] = await Promise.allSettled([
    read('rilis_infografis?' + apiCols + '&order=tanggal_rilis.desc.nullslast,inf_id.desc&limit=1000'),
    read('infografis_bps?' + legacyCols + '&order=tanggal_rilis.desc,id.desc'),
  ]);
  if (api.status === 'rejected' && legacy.status === 'rejected') throw api.reason;
  const fromApi = (api.value ?? []).map(mapApi).filter(Boolean);
  // Infografis manual yang menunjuk halaman WebAPI yang sama tidak ditampilkan dua kali.
  const urls = new Set(fromApi.map((item) => item.url));
  const fromLegacy = (legacy.value ?? []).map(mapLegacy).filter((item) => item && !urls.has(item.url));
  return [...fromApi, ...fromLegacy].sort((a, b) => b.sortDate.localeCompare(a.sortDate));
}
