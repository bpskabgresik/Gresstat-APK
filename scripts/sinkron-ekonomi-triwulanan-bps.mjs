// Sinkron pertumbuhan ekonomi triwulanan Kabupaten Gresik: WebAPI BPS Jawa Timur → Supabase.
// Sumber: domain 3500, var 629 "Laju Pertumbuhan (y-on-y) PDRB Triwulanan Menurut Kabupaten/Kota".
//   node scripts/sinkron-ekonomi-triwulanan-bps.mjs --dry-run   # hanya baca WebAPI
//   node scripts/sinkron-ekonomi-triwulanan-bps.mjs             # simpan ke Supabase
// Butuh BPS_WEBAPI_KEY, dan untuk menyimpan: SUPABASE_URL + SUPABASE_SECRET_KEY.
import { pathToFileURL } from 'node:url';
import { BPS_API } from '../src/config/api.config.js';

const DOMAIN = '3500'; // Provinsi Jawa Timur
const VARIABLE = '629';
const GEOGRAFI = 'Kabupaten Gresik';
const JUMLAH_TAHUN = 2;
const SUMBER_URL = 'https://jatim.bps.go.id/id/statistics-table/2/NjI5IzI=/' +
  'laju-pertumbuhan--y-on-y--produk-domestik-regional-bruto--pdrb--triwulanan-atas-dasar-harga-konstan--2010-100--' +
  'menurut-kabupaten-kota-provinsi-jawa-timur--persen-.html';
const BULAN_TRIWULAN = { 31: 3, 32: 6, 33: 9, 34: 12 };

function bpsUrl(path) {
  return BPS_API.BASE_URL + '/' + path.join('/') + '?lang=' + BPS_API.LANG;
}

async function bacaJson(path, key) {
  // Jangan mencetak URL: berisi kunci WebAPI BPS.
  const response = await fetch(bpsUrl([...path, 'key', key]), {
    redirect: 'error',
    signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS),
  });
  if (!response.ok) throw new Error('WebAPI BPS mengembalikan HTTP ' + response.status + '.');
  const payload = await response.json().catch(() => null);
  if (payload?.status !== 'OK') throw new Error('Respons WebAPI BPS tidak berstatus OK.');
  return payload;
}

export function bacaTriwulan(payload, tahun) {
  if (payload?.['data-availability'] !== 'available' || !Array.isArray(payload.vervar) ||
      !Array.isArray(payload.turtahun) || !payload.datacontent) {
    return [];
  }
  const gresik = payload.vervar.find((entry) => entry.label === GEOGRAFI);
  const variable = payload.var?.find((entry) => String(entry.val) === VARIABLE);
  const turvar = payload.turvar?.[0]?.val;
  if (!gresik || !variable || turvar === undefined) {
    throw new Error('Dimensi WebAPI triwulanan tidak sesuai untuk Kabupaten Gresik.');
  }

  const rows = [];
  for (const [periodId, bulan] of Object.entries(BULAN_TRIWULAN)) {
    const period = payload.turtahun.find((entry) => String(entry.val) === periodId);
    if (!period) continue;
    const raw = payload.datacontent[String(gresik.val) + VARIABLE + String(turvar) + String(tahun.th_id) + periodId];
    const nilai = Number(raw);
    if (!Number.isFinite(nilai)) continue;
    const periode = tahun.th + '-' + String(bulan).padStart(2, '0') + '-01';
    if (periode > new Date().toISOString().slice(0, 10)) continue;
    rows.push({ kode: 'ekonomi', periode, nilai, url_sumber: SUMBER_URL });
  }
  return rows;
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

  const daftarTahun = await bacaJson(['list', 'model', 'th', 'domain', DOMAIN, 'var', VARIABLE], key);
  const tahun = (daftarTahun.data?.[1] ?? [])
    .filter((row) => /^\d{4}$/.test(row?.th ?? '') && Number(row.th) <= new Date().getFullYear())
    .sort((a, b) => Number(b.th) - Number(a.th))
    .slice(0, JUMLAH_TAHUN);
  if (!tahun.length) throw new Error('Tahun triwulanan tidak tersedia di WebAPI.');

  const rows = [];
  for (const item of tahun) {
    const payload = await bacaJson(
      ['list', 'model', 'data', 'domain', DOMAIN, 'var', VARIABLE, 'th', String(item.th_id)],
      key,
    );
    rows.push(...bacaTriwulan(payload, item));
  }
  rows.sort((a, b) => a.periode.localeCompare(b.periode));
  if (!rows.length) throw new Error('Tidak ada angka triwulanan yang sesuai di WebAPI.');

  const latest = rows.at(-1);
  console.log(latest.kode + ' · ' + latest.periode + ' · ' + latest.nilai + '% y-on-y');
  if (dryRun) {
    console.log('Uji baca selesai. ' + rows.length + ' triwulan siap dikirim.');
    return;
  }

  const response = await fetch(supabaseUrl + '/rest/v1/rpc/sinkron_indikator_bps', {
    method: 'POST',
    headers: { apikey: secret, Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: JSON.stringify({ data_bps: rows }),
    signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS),
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => null);
    throw new Error('Supabase gagal menyimpan data triwulanan (HTTP ' + response.status + ')' +
      (detail?.message ? ': ' + detail.message : '.') +
      (response.status === 400 ? ' Jalankan migrasi 20261211100000_indikator_ekonomi_triwulanan.sql.' : ''));
  }
  console.log('Supabase: ' + rows.length + ' triwulan tersimpan/diperbarui.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
