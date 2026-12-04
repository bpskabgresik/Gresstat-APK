import { getSupabaseConfig } from '../config/api.config';

// Sumber: public.tabel_statistik, diisi dari WebAPI BPS oleh scripts/sinkron-tabel-bps.mjs.
const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const tanggal = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' });
const PESAN = 'Periksa URL dan publishable key Supabase di .env.local.';

export const RUMPUN = [
  { id: 1, label: 'Sosial & Penduduk' },
  { id: 2, label: 'Ekonomi & Perdagangan' },
  { id: 3, label: 'Pertanian & Pertambangan' },
];

async function baca(path, signal) {
  const { url, headers } = getSupabaseConfig(PESAN);
  const response = await fetch(url + '/rest/v1/' + path, { headers, signal });
  if (!response.ok) {
    throw new Error(response.status === 404
      ? 'Tabel statistik belum tersedia. Jalankan migrasi dan sinkron tabel.'
      : 'Supabase mengembalikan HTTP ' + response.status + '.');
  }
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
  return rows;
}

function petaMeta(row) {
  if (!Number.isSafeInteger(row?.var_id) || typeof row.judul !== 'string') return null;
  return {
    id: row.var_id,
    title: row.judul,
    subject: row.subjek ?? 'Lainnya',
    groupId: row.rumpun_id ?? 0,
    unit: row.satuan,
    years: Array.isArray(row.tahun_tersedia) ? row.tahun_tersedia : [],
    updated: row.diperbarui_bps ? tanggal.format(new Date(row.diperbarui_bps)) : null,
  };
}

// Daftar tabel tanpa isi data (ringan). PostgREST membatasi 1000 baris per permintaan.
export async function getDaftarTabel({ signal } = {}) {
  const kolom = 'var_id,judul,subjek,rumpun_id,satuan,tahun_tersedia,diperbarui_bps';
  const hasil = [];
  for (let offset = 0; offset < 10000; offset += 1000) {
    const rows = await baca('tabel_statistik?select=' + kolom + '&order=rumpun_id,subjek,judul,var_id&limit=1000&offset=' + offset, signal);
    hasil.push(...rows);
    if (rows.length < 1000) break;
  }
  return hasil.map(petaMeta).filter(Boolean);
}

// Satu tabel lengkap. bookId = var_id (nama parameter mengikuti useBpsQuery).
export async function getTabel({ bookId, signal } = {}) {
  const varId = Number(bookId);
  if (!Number.isSafeInteger(varId) || varId <= 0) return [];
  const rows = await baca('tabel_statistik?select=*&var_id=eq.' + varId, signal);
  return rows.filter((row) => row?.data && typeof row.data === 'object').map((row) => ({
    ...petaMeta(row),
    definition: row.definisi,
    notes: row.catatan,
    url: row.url_sumber,
    data: row.data,
  }));
}

export function formatNilai(value) {
  return Number.isFinite(value) ? angka.format(value) : '—';
}

const tanpaLabel = (label) => /^(tidak ada|tahun|tahunan)?$/i.test(String(label ?? '').trim());

// Susun tabel: baris = vervar, kolom = tahun × turtahun, untuk satu turvar.
export function susunTabel(tabel, turvarVal) {
  const { vervar = [], turvar = [], tahun = [], turtahun = [], nilai = {} } = tabel?.data ?? {};
  const varId = String(tabel?.id ?? '');
  const tv = turvarVal ?? turvar[0]?.[0] ?? '0';
  const satuTurtahun = turtahun.length <= 1 && tanpaLabel(turtahun[0]?.[1]);
  const kolom = [];
  for (const [thVal, thLabel] of [...tahun].sort((a, b) => Number(a[1]) - Number(b[1]))) {
    for (const [ttVal, ttLabel] of turtahun) {
      kolom.push({ key: thVal + ':' + ttVal, label: satuTurtahun || tanpaLabel(ttLabel) ? thLabel : ttLabel + ' ' + thLabel, thVal, ttVal });
    }
  }
  const baris = vervar.map(([vvVal, vvLabel]) => ({
    key: vvVal,
    label: vvLabel,
    values: kolom.map((col) => {
      const value = nilai[vvVal + varId + tv + col.thVal + col.ttVal];
      return Number.isFinite(value) ? value : null;
    }),
  }));
  const terisi = kolom.map((_, index) => baris.some((row) => row.values[index] !== null));
  const columns = kolom.filter((_, index) => terisi[index]);
  const rows = baris
    .map((row) => ({ ...row, values: row.values.filter((_, index) => terisi[index]) }))
    .filter((row) => row.values.some((value) => value !== null));
  return {
    rowHeader: tabel?.data?.labelvervar || 'Rincian',
    measures: turvar.filter(([, label]) => !tanpaLabel(label)).map(([val, label]) => ({ val, label })),
    columns,
    rows,
  };
}

// Baris untuk CSV/teks: header + isi (angka mentah, titik desimal).
export function barisEkspor(tabel, susunan) {
  return [
    [susunan.rowHeader, ...susunan.columns.map((col) => col.label)],
    ...susunan.rows.map((row) => [row.label, ...row.values.map((value) => (value === null ? '' : String(value)))]),
  ];
}
