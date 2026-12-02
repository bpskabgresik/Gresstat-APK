import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { BPS_API, buildBpsUrl } from '../src/config/api.config.js';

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
      const nilai = Number(raw);
      if (!Number.isFinite(nilai) || (kode === 'penduduk' && (!Number.isSafeInteger(nilai) || nilai <= 0)) ||
          (kode === 'ipm' && (nilai < 0 || nilai > 100))) {
        throw new Error('Nilai WebAPI tidak sesuai untuk ' + kode);
      }
      const periode = year.label + '-' + String(month).padStart(2, '0') + '-01';
      const today = new Date().toISOString().slice(0, 10);
      if (periode > today) continue;
      entries.set(periode, { kode, periode, nilai, url_sumber: sourceUrl });
    }
  }
  if (!entries.size) throw new Error('Tidak ada nilai WebAPI yang sesuai untuk ' + kode);
  return [...entries.values()];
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
    const ids = item.periodIds;
    if (!Array.isArray(ids) || !ids.length || !ids.every((id) => typeof id === 'string' && /^\d+$/.test(id))) {
      throw new Error('Isi periodIds dari daftar tahun BPS untuk ' + item.kode);
    }
    try {
      // Jangan mencetak `url`: berisi kunci WebAPI BPS.
      const url = buildBpsUrl(['list', 'model', 'data'], { var: item.variable.id, th: ids }, key);
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(BPS_API.TIMEOUT_MS) });
      if (!response.ok) throw new Error('Respons BPS gagal');
      const payload = await response.json();
      if (payload.status !== 'OK') throw new Error('Data BPS tidak tersedia');
      return bacaDeret(payload, item);
    } catch {
      throw new Error('WebAPI tidak dapat dibaca atau metadata tidak cocok untuk ' + item.kode);
    }
  }));

  let failed = false;
  for (const result of results) {
    if (result.status === 'rejected') {
      failed = true;
      console.error(result.reason.message);
      continue;
    }
    const rows = result.value.sort((a, b) => a.periode.localeCompare(b.periode));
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
    console.log(result.value[0].kode + ': ' + result.value.length + ' periode diterima.');
  }
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch((error) => {
    console.error(error instanceof SyntaxError ? 'Format konfigurasi JSON tidak valid.' : error.message);
    process.exitCode = 1;
  });
}
