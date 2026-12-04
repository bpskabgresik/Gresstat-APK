// Fungsi bersama skrip sinkron WebAPI BPS → Supabase. Hanya dijalankan di komputer/GitHub Actions.
import { BPS_API, buildBpsUrl } from '../../src/config/api.config.js';

const entities = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…' };

// Ubah HTML WebAPI (abstrak, isi berita) ke teks biasa; poin daftar jadi baris "• ", paragraf dipisah baris baru.
export function htmlKeTeks(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<br\s*\/?>|<\/(p|div|li|ul|ol|h\d|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|#x[\da-f]+|[a-z]+);/gi, (match, code) => {
      if (code[0] !== '#') return entities[code.toLowerCase()] ?? match;
      const value = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return Number.isFinite(value) ? String.fromCodePoint(value) : match;
    })
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export function slug(text) {
  return String(text).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120) || 'detail';
}

export function ukuranMb(value) {
  const match = /^\s*(\d+(?:\.\d+)?)\s*MB\s*$/i.exec(String(value ?? ''));
  return match ? Number(match[1]) : null;
}

export function urlWebApi(value) {
  return typeof value === 'string' && /^https:\/\/webapi\.bps\.go\.id\/[^\s]+$/.test(value) ? value : null;
}

export function bacaKunci() {
  const key = process.env.BPS_WEBAPI_KEY?.trim();
  if (!key) throw new Error('Atur BPS_WEBAPI_KEY.');
  return key;
}

export function bacaSupabase() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url ?? '') || !secret?.startsWith('sb_secret_')) {
    throw new Error('Atur SUPABASE_URL dan SUPABASE_SECRET_KEY untuk menyimpan data.');
  }
  return { url, secret };
}

// WebAPI membalas HTTP 429 bila permintaan terlalu rapat: beri jeda minimal antarpermintaan (global).
const JEDA_MS = Number(process.env.BPS_JEDA_MS ?? 350);
let antrean = Promise.resolve();
function tungguGiliran() {
  const giliran = antrean.then(() => new Promise((resolve) => setTimeout(resolve, JEDA_MS)));
  antrean = giliran;
  return giliran;
}

// GET WebAPI BPS. Jangan pernah mencetak URL: berisi kunci.
export async function ambilBps(segments, params, key, { percobaan = 6 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= percobaan; attempt++) {
    let tunggu = 1500 * attempt;
    try {
      await tungguGiliran();
      const response = await fetch(buildBpsUrl(segments, params, key), {
        redirect: 'error', signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS),
      });
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('retry-after'));
        tunggu = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 5000 * 2 ** (attempt - 1);
        throw new Error('HTTP 429 (terlalu banyak permintaan)');
      }
      if (response.status >= 500) throw new Error('HTTP ' + response.status);
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status + (payload?.message ? ': ' + payload.message : '')), { final: true });
      if (payload?.status !== 'OK') throw Object.assign(new Error(payload?.message ?? 'status bukan OK'), { final: true });
      return payload;
    } catch (error) {
      lastError = error;
      if (error.final || attempt === percobaan) break;
      if (error instanceof TypeError || error.name === 'TimeoutError') tunggu = 4000 * attempt; // koneksi diputus
      await new Promise((resolve) => setTimeout(resolve, Math.min(tunggu, 60000)));
    }
  }
  throw new Error(segments.join('/') + ' ' + JSON.stringify(params ?? {}) + ' gagal: ' + (lastError?.message ?? lastError));
}

// Ambil semua halaman model list (news, publication, infographic, var, pressrelease, ...).
export async function ambilSemuaHalaman(model, key, params = {}, maxHalaman = 200) {
  const rows = [];
  let pages = 1;
  for (let page = 1; page <= Math.min(pages, maxHalaman); page++) {
    const payload = await ambilBps(['list', 'model', model], { ...params, page }, key);
    if (payload['data-availability'] !== 'available') break;
    const [paging, list] = payload.data ?? [];
    if (!Array.isArray(list)) throw new Error('Struktur daftar ' + model + ' berubah.');
    pages = paging?.pages ?? 1;
    rows.push(...list);
  }
  return rows;
}

// Jalankan `fn` untuk setiap item dengan jumlah paralel terbatas.
export async function paralel(items, batas, fn) {
  const hasil = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(batas, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      try {
        hasil[index] = { ok: true, value: await fn(items[index], index) };
      } catch (error) {
        hasil[index] = { ok: false, error };
      }
    }
  }));
  return hasil;
}

// Upsert baris ke tabel Supabase lewat REST (service_role), per potongan.
export async function upsertSupabase(table, semua, conflict, { potongan = 200 } = {}) {
  const { url, secret } = bacaSupabase();
  // WebAPI kadang mengulang item yang sama di halaman berbeda; satu kiriman upsert tidak boleh memuat kunci ganda.
  const rows = [...new Map(semua.map((row) => [row[conflict], row])).values()];
  for (let i = 0; i < rows.length; i += potongan) {
    const response = await fetch(url + '/rest/v1/' + table + '?on_conflict=' + conflict, {
      method: 'POST',
      headers: {
        apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(rows.slice(i, i + potongan)),
      signal: AbortSignal.timeout(120000),
    });
    if (!response.ok) {
      const detail = await response.json().catch(() => null);
      throw new Error('Supabase gagal menyimpan ' + table + ' (HTTP ' + response.status + ')' +
        (detail?.message ? ': ' + detail.message : '') +
        (response.status === 404 ? ' Jalankan migrasi terbaru (npm run db:push).' : ''));
    }
  }
  return rows.length;
}

export const argumen = {
  dryRun: process.argv.includes('--dry-run'),
  hanya: (process.argv.find((arg) => arg.startsWith('--hanya=')) ?? '').slice(8).split(',').filter(Boolean),
};
