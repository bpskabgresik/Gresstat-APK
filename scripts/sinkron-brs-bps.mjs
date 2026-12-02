// Sinkron Berita Resmi Statistik (BRS) BPS Kabupaten Gresik: WebAPI BPS → Supabase (public.rilis_brs).
//   node scripts/sinkron-brs-bps.mjs --dry-run   # hanya baca WebAPI, tidak menyimpan
//   node scripts/sinkron-brs-bps.mjs             # baca lalu simpan lewat RPC sinkron_rilis_brs
// Butuh BPS_WEBAPI_KEY, dan untuk menyimpan: SUPABASE_URL + SUPABASE_SECRET_KEY.
import { pathToFileURL } from 'node:url';
import { BPS_API, buildBpsUrl } from '../src/config/api.config.js';

const MAX_PAGES = 50;
const pdfPattern = /^https:\/\/webapi\.bps\.go\.id\/download\.php\?f=[A-Za-z0-9_-]+$/;
const coverPattern = /^https:\/\/webapi\.bps\.go\.id\/cover\.php\?f=[A-Za-z0-9_-]+$/;
const entities = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

// Abstrak WebAPI berupa HTML (<ul><li>…). Ubah ke teks biasa; poin daftar jadi baris "• ".
export function htmlKeTeks(html) {
  if (typeof html !== 'string') return '';
  return html
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<br\s*\/?>|<\/(p|div|li|ul|ol|h\d)>/gi, '\n')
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

export function bacaRilis(row) {
  const brsId = Number(row?.brs_id);
  const size = /^\s*(\d+(?:\.\d+)?)\s*MB\s*$/i.exec(String(row?.size ?? ''));
  const updated = typeof row?.updt_date === 'string' && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(row.updt_date)
    ? row.updt_date.replace(' ', 'T') + '+07:00' // WebAPI memakai waktu WIB tanpa zona
    : null;
  if (!Number.isSafeInteger(brsId) || brsId <= 0 || String(row.domain ?? BPS_API.DOMAIN) !== BPS_API.DOMAIN ||
      typeof row.title !== 'string' || !row.title.trim() || !Number.isInteger(row.subj_id) ||
      typeof row.subj !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.rl_date ?? '') ||
      !pdfPattern.test(row.pdf ?? '')) {
    throw new Error('Format BRS dari WebAPI tidak sesuai (brs_id ' + row?.brs_id + ').');
  }
  return {
    brs_id: brsId,
    judul: row.title.replace(/\s+/g, ' ').trim(),
    subjek_id: row.subj_id,
    subjek: row.subj.trim(),
    kategori: typeof row.subcsa === 'string' ? row.subcsa.trim() : null,
    ringkasan: htmlKeTeks(row.abstract),
    tanggal_rilis: row.rl_date,
    diperbarui: updated,
    url_pdf: row.pdf,
    ukuran_mb: size ? Number(size[1]) : null,
    url_sampul: coverPattern.test(row.thumbnail ?? '') ? row.thumbnail : null,
  };
}

async function ambilHalaman(page, key) {
  // Jangan mencetak URL: berisi kunci WebAPI BPS.
  const url = buildBpsUrl(['list', 'model', 'pressrelease'], { page }, key);
  let response;
  try {
    response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS) });
  } catch (error) {
    throw new Error('WebAPI BPS tidak terjangkau (halaman ' + page + '): ' + (error?.name ?? 'galat jaringan'));
  }
  if (!response.ok) throw new Error('WebAPI BPS mengembalikan HTTP ' + response.status + ' (halaman ' + page + ').');
  const payload = await response.json().catch(() => null);
  if (payload?.status !== 'OK') throw new Error('Respons WebAPI BPS tidak berstatus OK (halaman ' + page + ').');
  if (payload['data-availability'] !== 'available') return { pages: 0, rows: [] };
  const [paging, rows] = payload.data ?? [];
  if (!Number.isInteger(paging?.pages) || !Array.isArray(rows)) {
    throw new Error('Struktur data WebAPI BPS berubah (halaman ' + page + ').');
  }
  return { pages: paging.pages, rows };
}

export async function sync() {
  const dryRun = process.argv.includes('--dry-run');
  const key = process.env.BPS_WEBAPI_KEY;
  const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  const secret = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!key) throw new Error('Atur BPS_WEBAPI_KEY.');
  if (!dryRun && (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabaseUrl ?? '') || !secret?.startsWith('sb_secret_'))) {
    throw new Error('Atur SUPABASE_URL dan SUPABASE_SECRET_KEY untuk menyimpan data.');
  }

  const rilis = new Map();
  let pages = 1;
  for (let page = 1; page <= Math.min(pages, MAX_PAGES); page++) {
    const result = await ambilHalaman(page, key);
    pages = result.pages;
    for (const row of result.rows) {
      const item = bacaRilis(row);
      rilis.set(item.brs_id, item);
    }
  }
  if (!rilis.size) throw new Error('WebAPI BPS tidak mengembalikan BRS untuk domain ' + BPS_API.DOMAIN + '.');

  const rows = [...rilis.values()].sort((a, b) => b.tanggal_rilis.localeCompare(a.tanggal_rilis) || b.brs_id - a.brs_id);
  console.log(rows.length + ' BRS dibaca dari ' + pages + ' halaman. Terbaru: ' + rows[0].tanggal_rilis + ' · ' + rows[0].judul);
  if (dryRun) {
    console.log('Uji baca selesai, tidak ada yang disimpan.');
    return;
  }

  const response = await fetch(supabaseUrl + '/rest/v1/rpc/sinkron_rilis_brs', {
    method: 'POST',
    headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data_brs: rows }),
    signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error('Supabase gagal menyimpan BRS (HTTP ' + response.status + ')' +
      (detail?.message ? ': ' + detail.message : '.') +
      (response.status === 404 ? ' Jalankan migrasi supabase/migrations/20261202100000_rilis_brs.sql.' : ''));
  }
  console.log('Supabase: ' + (await response.json()) + ' BRS tersimpan/diperbarui.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
