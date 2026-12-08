import { getSupabaseConfig } from '../config/api.config';

// Sumber utama: public.rilis_berita (WebAPI BPS, scripts/sinkron-konten-bps.mjs).
// Cadangan: public.berita_bps (diisi manual) bila tabel WebAPI belum ada/kosong.
const newsIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const legacyUrlPattern = /^https:\/\/gresikkab\.bps\.go\.id\/id\/news\/\d{4}\/\d{2}\/\d{2}\/\d+\/[^/?#]+\.html$/;
const apiUrlPattern = /^https:\/\/gresikkab\.bps\.go\.id\/id\/news\//;
const imagePattern = /^https:\/\/webapi\.bps\.go\.id\//;
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});
const PESAN = 'Periksa URL dan publishable key Supabase di .env.local.';

function parseDate(value) {
  const date = new Date(value + 'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && Number.isFinite(date.getTime()) ? date : null;
}

function ringkas(text, max = 220) {
  const first = text.split('\n').find((line) => line.trim()) ?? '';
  return first.length > max ? first.slice(0, max).replace(/\s+\S*$/, '') + '…' : first;
}

function mapApi(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (!Number.isSafeInteger(row?.news_id) || typeof row.judul !== 'string' || !date ||
      !apiUrlPattern.test(row.url_sumber ?? '')) return null;
  const isi = typeof row.isi === 'string' ? row.isi : '';
  return {
    id: String(row.news_id),
    title: row.judul,
    category: row.kategori || 'Berita',
    summary: ringkas(isi),
    paragraphs: isi.split('\n').map((line) => line.trim()).filter(Boolean),
    date: dateFormat.format(date),
    sortDate: row.tanggal_rilis,
    url: row.url_sumber,
    imageUrl: imagePattern.test(row.url_gambar ?? '') ? row.url_gambar : null,
  };
}

function mapLegacy(row) {
  const date = parseDate(row?.tanggal_rilis);
  if (!newsIdPattern.test(row?.id ?? '') || !legacyUrlPattern.test(row.url_sumber ?? '') || !date) return null;
  return {
    id: row.id,
    title: row.judul,
    category: row.kategori,
    summary: row.ringkasan,
    paragraphs: null,
    date: dateFormat.format(date),
    sortDate: row.tanggal_rilis,
    url: row.url_sumber,
    imageUrl: null,
  };
}

export async function getBeritaBps({ bookId, signal } = {}) {
  const { url: projectUrl, headers } = getSupabaseConfig(PESAN);
  async function read(path) {
    const response = await fetch(projectUrl + '/rest/v1/' + path, { headers, signal });
    if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
    return rows;
  }
  const apiCols = 'select=news_id,judul,kategori,isi,tanggal_rilis,url_gambar,url_sumber';
  const legacyCols = 'select=id,judul,kategori,tanggal_rilis,ringkasan,url_sumber';

  if (bookId !== undefined) {
    if (/^\d+$/.test(String(bookId))) return (await read('rilis_berita?' + apiCols + '&news_id=eq.' + bookId)).map(mapApi).filter(Boolean);
    if (typeof bookId !== 'string' || !newsIdPattern.test(bookId)) return [];
    return (await read('berita_bps?' + legacyCols + '&id=eq.' + bookId)).map(mapLegacy).filter(Boolean);
  }

  const [api, legacy] = await Promise.allSettled([
    read('rilis_berita?' + apiCols + '&order=tanggal_rilis.desc,news_id.desc&limit=1000'),
    read('berita_bps?' + legacyCols + '&order=tanggal_rilis.desc,id.desc'),
  ]);
  if (api.status === 'rejected' && legacy.status === 'rejected') throw api.reason;
  const fromApi = (api.value ?? []).map(mapApi).filter(Boolean);
  // Berita manual yang sudah ada di WebAPI (judul sama) tidak ditampilkan dua kali.
  const titles = new Set(fromApi.map((item) => item.title.toLowerCase()));
  const fromLegacy = (legacy.value ?? []).map(mapLegacy).filter((item) => item && !titles.has(item.title.toLowerCase()));
  return [...fromApi, ...fromLegacy].sort((a, b) => b.sortDate.localeCompare(a.sortDate));
}
