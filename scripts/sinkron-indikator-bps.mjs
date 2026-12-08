import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { BPS_API, buildBpsUrl } from '../src/config/api.config.js';
import { ambilBps, ambilSemuaHalaman, htmlKeTeks } from './lib/bps.mjs';

const codes = ['ekonomi', 'penduduk', 'ipm', 'inflasi'];
const months = 'januari februari maret april mei juni juli agustus september oktober november desember'.split(' ');

export function bacaDeret(payload, config) {
  const { kode, sourceUrl, variable, geography, measure, allYear } = config;
  const { var: variables, vervar, turvar, tahun, turtahun, datacontent } = payload;
  const find = (dimension, id) => dimension?.find((entry) => String(entry.val) === id);
  if (!codes.includes(kode) || !/^https:\/\/gresikkab\.bps\.go\.id\//.test(sourceUrl) ||
      !find(variables, variable.id) || !find(vervar, geography.id) || !find(turvar, measure.id) ||
      !Array.isArray(tahun) || !Array.isArray(turtahun) || !datacontent) {
    throw new Error('Dimensi WebAPI tidak sesuai untuk ' + kode);
  }

  const checks = [[variables, variable], [vervar, geography], [turvar, measure]];
  if (kode !== 'inflasi') checks.push([turtahun, allYear]);
  for (const [dimension, expected] of checks) {
    const item = expected && find(dimension, expected.id);
    if (!item || String(item.label).trim().toLowerCase() !== expected.label?.trim().toLowerCase()) {
      throw new Error('Label dimensi berubah untuk ' + kode);
    }
  }

  const entries = new Map();
  for (const year of tahun) {
    if (!/^(19|20)\d{2}$/.test(String(year.label))) continue;
    const periods = kode === 'inflasi' ? turtahun : [find(turtahun, allYear.id)];
    for (const period of periods) {
      const month = kode === 'inflasi'
        ? months.indexOf(String(period.label).trim().toLowerCase()) + 1
        : 1;
      if (!month) continue;
      const raw = datacontent[geography.id + variable.id + measure.id + year.val + period.val];
      if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(raw))) continue;
      // skala: mis. proyeksi penduduk dalam ribu jiwa → jiwa (skala 1000).
      const skala = Number(config.skala ?? 1);
      const nilai = kode === 'penduduk' ? Math.round(Number(raw) * skala) : Number(raw) * skala;
      const periode = year.label + '-' + String(month).padStart(2, '0') + '-01';
      // Tabel BPS pernah berisi angka di luar seri (mis. PDRB 2023 = 100 di var 38): lewati, jangan simpan.
      if (kode === 'ekonomi' && Math.abs(nilai) > 30) {
        console.warn('Peringatan: ekonomi ' + periode + ' = ' + nilai + ' tidak wajar untuk laju pertumbuhan, dilewati.');
        continue;
      }
      if (!Number.isFinite(nilai) || (kode === 'penduduk' && (!Number.isSafeInteger(nilai) || nilai <= 0)) ||
          (kode === 'ipm' && (nilai < 0 || nilai > 100))) {
        throw new Error('Nilai WebAPI tidak sesuai untuk ' + kode);
      }
      const today = new Date().toISOString().slice(0, 10);
      if (periode > today) continue;
      entries.set(periode, { kode, periode, nilai, url_sumber: sourceUrl });
    }
  }
  return [...entries.values()];
}

// periodIds di konfigurasi bersifat opsional. Tanpa itu, pakai tahun terbaru dari WebAPI (≤ tahun berjalan).
async function idTahun(item, key) {
  if (Array.isArray(item.periodIds) && item.periodIds.length) return item.periodIds;
  const rows = await ambilSemuaHalaman('th', key, { var: item.variable.id });
  const sekarang = new Date().getFullYear();
  return rows.map((row) => ({ id: String(row.th_id), tahun: Number(row.th) }))
    .filter((row) => /^\d+$/.test(row.id) && row.tahun <= sekarang)
    .sort((a, b) => b.tahun - a.tahun)
    .slice(0, Number(item.jumlahTahun ?? 6))
    .map((row) => row.id);
}

// Angka inflasi y-on-y resmi dari ringkasan BRS IHK, mis. "Pada November 2026 terjadi inflasi year on year
// (y-on-y) Kabupaten Gresik sebesar 2,67 persen". Kembalikan Map periode → nilai (deflasi bernilai negatif).
// Dipakai karena tabel dinamis 414 pernah berisi angka y-to-d di sel bulan berjalan.
export function inflasiDariBrs(brsRows) {
  const result = new Map();
  const pattern = /Pada\s+([A-Za-z]+)\s+(\d{4})\s+terjadi\s+(inflasi|deflasi)\s+year\s+on\s+year\b[^.]*?sebesar\s+(\d+(?:,\d+)?)\s+persen/i;
  for (const row of brsRows) {
    if (row?.subj_id !== 1) continue; // Perkembangan Indeks Harga Konsumen
    const match = pattern.exec(htmlKeTeks(row.abstract));
    const month = match ? months.indexOf(match[1].toLowerCase()) + 1 : 0;
    if (!month) continue;
    const periode = match[2] + '-' + String(month).padStart(2, '0') + '-01';
    const nilai = Number(match[4].replace(',', '.')) * (match[3].toLowerCase() === 'deflasi' ? -1 : 1);
    if (!result.has(periode)) result.set(periode, nilai);
  }
  return result;
}

async function ambilBrsTerbaru(key, pages = 2) {
  const rows = [];
  for (let page = 1; page <= pages; page++) {
    const url = buildBpsUrl(['list', 'model', 'pressrelease'], { page }, key);
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS) });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const payload = await response.json();
    rows.push(...(payload?.data?.[1] ?? []));
    if (page >= (payload?.data?.[0]?.pages ?? 0)) break;
  }
  return rows;
}

export function cocokkanInflasi(rows, resmi) {
  return rows.map((row) => {
    const brs = resmi.get(row.periode);
    if (brs === undefined || Math.abs(brs - row.nilai) < 0.005) return row;
    console.warn('Peringatan: tabel WebAPI inflasi ' + row.periode + ' = ' + row.nilai +
      ', BRS resmi = ' + brs + '. Memakai angka BRS.');
    return { ...row, nilai: brs };
  });
}

export async function sync() {
  const pilot = process.argv.includes('--uji-inflasi');
  const dryRun = process.argv.includes('--dry-run');
  const expectedCodes = pilot ? ['inflasi'] : codes;
  const key = process.env.BPS_WEBAPI_KEY;
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, '');
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error('Atur BPS_WEBAPI_KEY.');
  if (!dryRun && (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(supabaseUrl) || !secret?.startsWith('sb_secret_'))) {
    throw new Error('Atur SUPABASE_URL dan SUPABASE_SECRET_KEY untuk menyimpan data.');
  }

  const configPath = pilot ? 'scripts/seri-bps.inflasi.json' : 'scripts/seri-bps.json';
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  if (!Array.isArray(config) || config.length !== expectedCodes.length ||
      !expectedCodes.every((code) => config.some((item) => item?.kode === code))) {
    throw new Error('Periksa seri yang dikonfigurasi di ' + configPath);
  }

  const results = await Promise.allSettled(config.map(async (item) => {
    if (!/^\d+$/.test(item.variable?.id)) throw new Error('ID variabel belum diverifikasi untuk ' + item.kode);
    const ids = await idTahun(item, key);
    if (!ids.length || !ids.every((id) => typeof id === 'string' && /^\d+$/.test(id))) {
      throw new Error('Tahun tidak tersedia di WebAPI untuk ' + item.kode);
    }
    const entries = new Map();
    // WebAPI menerima paling banyak 3 tahun per permintaan.
    for (let i = 0; i < ids.length; i += 3) {
      const payload = await ambilBps(['list', 'model', 'data'], { var: item.variable.id, th: ids.slice(i, i + 3) }, key);
      if (payload['data-availability'] !== 'available') continue;
      for (const row of bacaDeret(payload, item)) entries.set(row.periode, row);
    }
    if (!entries.size) throw new Error('Tidak ada nilai WebAPI yang sesuai untuk ' + item.kode);
    return [...entries.values()];
  }));

  let resmi = new Map();
  if (results.some((result) => result.status === 'fulfilled' && result.value[0]?.kode === 'inflasi')) {
    try {
      resmi = inflasiDariBrs(await ambilBrsTerbaru(key));
    } catch {
      console.warn('Peringatan: BRS inflasi tidak terbaca, angka tabel WebAPI dipakai tanpa pemeriksaan silang.');
    }
  }

  let failed = false;
  for (const result of results) {
    if (result.status === 'rejected') {
      failed = true;
      console.error(result.reason.message);
      continue;
    }
    const sorted = result.value.sort((a, b) => a.periode.localeCompare(b.periode));
    const rows = sorted[0]?.kode === 'inflasi' ? cocokkanInflasi(sorted, resmi) : sorted;
    const latest = rows.at(-1);
    console.log(latest.kode + ' · ' + latest.periode + ' · ' + latest.nilai +
      (latest.kode === 'inflasi' ? '% y-on-y' : ''));
    if (dryRun) {
      console.log('Uji baca selesai. ' + rows.length + ' periode siap dikirim.');
      continue;
    }
    try {
      const response = await fetch(supabaseUrl + '/rest/v1/rpc/sinkron_indikator_bps', {
        method: 'POST',
        headers: { apikey: secret, 'Content-Type': 'application/json' },
        body: JSON.stringify({ data_bps: rows }),
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) {
        failed = true;
        console.error('Supabase gagal menyimpan ' + latest.kode + ' (HTTP ' + response.status + ').');
        continue;
      }
    } catch {
      failed = true;
      console.error('Permintaan ke Supabase gagal untuk ' + latest.kode);
      continue;
    }
    console.log(latest.kode + ': ' + rows.length + ' periode diterima.');
  }
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch((error) => {
    console.error(error instanceof SyntaxError ? 'Format konfigurasi JSON tidak valid.' : error.message);
    process.exitCode = 1;
  });
}
