// Sinkron tabel statistik dinamis BPS Kabupaten Gresik: WebAPI BPS → Supabase (public.tabel_statistik).
//   node scripts/sinkron-tabel-bps.mjs --dry-run          # hanya baca WebAPI
//   node scripts/sinkron-tabel-bps.mjs                    # baca lalu simpan
//   node scripts/sinkron-tabel-bps.mjs --hanya=38,83,414  # var tertentu saja
// Per tabel disimpan 3 tahun terbaru (batas WebAPI per permintaan), tidak melewati tahun berjalan.
import { pathToFileURL } from 'node:url';
import { ambilBps, ambilSemuaHalaman, argumen, bacaKunci, bacaSupabase, htmlKeTeks, paralel, slug, upsertSupabase } from './lib/bps.mjs';

const MAX_TAHUN = 3;
// Tabel yang dapat dibuka di WebAPI tetapi tidak tercantum di daftar var.
const VAR_TAMBAHAN = [38]; // Laju Pertumbuhan PDRB ADHK 2010 menurut lapangan usaha
const RUMPUN = { 1: 'Sosial dan Kependudukan', 2: 'Ekonomi dan Perdagangan', 3: 'Pertanian dan Pertambangan', 0: 'Lainnya' };
// Subjek yang dipakai tabel tetapi tidak tercantum di daftar subjek domain 3525.
const RUMPUN_SUBJEK_LAIN = /inflasi|harga|industri|keuangan|komunikasi|konstruksi|produk domestik|pdrb|perdagangan|ekspor|impor|energi/i;

const pasangan = (list) => (Array.isArray(list) ? list.map((item) => [String(item.val), String(item.label ?? '').trim()]) : []);
const teks = (value) => {
  const text = htmlKeTeks(typeof value === 'string' ? value : '');
  return text && text !== '-' ? text : null;
};

export function petaTabel(meta, payload, tahunTersedia, subjek) {
  const varInfo = payload.var?.[0] ?? {};
  const varId = Number(meta.var_id ?? varInfo.val);
  const judul = String(meta.title ?? varInfo.label ?? '').replace(/\s+/g, ' ').trim();
  const nilai = {};
  for (const [kunci, value] of Object.entries(payload.datacontent ?? {})) {
    const angka = typeof value === 'number' ? value : Number(String(value).replace(',', '.'));
    if (Number.isFinite(angka)) nilai[kunci] = angka;
  }
  if (!Number.isSafeInteger(varId) || !judul || !Object.keys(nilai).length) return null;
  const subjekId = Number(meta.sub_id ?? payload.subject?.[0]?.val) || null;
  const subjekNama = String(meta.sub_name ?? payload.subject?.[0]?.label ?? 'Lainnya').trim() || 'Lainnya';
  const rumpunId = subjek.get(subjekId) ?? (RUMPUN_SUBJEK_LAIN.test(subjekNama + ' ' + judul) ? 2 : 0);
  const updated = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(payload.last_update ?? '')
    ? payload.last_update.replace(' ', 'T') + '+07:00' : null;
  return {
    var_id: varId,
    judul,
    subjek_id: subjekId,
    subjek: subjekNama,
    rumpun_id: rumpunId,
    rumpun: RUMPUN[rumpunId],
    satuan: teks(meta.unit ?? varInfo.unit),
    definisi: teks(meta.def),
    catatan: teks(meta.notes ?? varInfo.note),
    tahun_tersedia: tahunTersedia,
    data: {
      labelvervar: String(payload.labelvervar ?? '').trim() || null,
      vervar: pasangan(payload.vervar),
      turvar: pasangan(payload.turvar),
      tahun: pasangan(payload.tahun),
      turtahun: pasangan(payload.turtahun),
      nilai,
    },
    diperbarui_bps: updated,
    url_sumber: 'https://gresikkab.bps.go.id/id/statistics-table/2/' +
      encodeURIComponent(Buffer.from(varId + '#2').toString('base64')) + '/' + slug(judul) + '.html',
  };
}

async function bacaTabel(meta, key, subjek) {
  const varId = meta.var_id;
  // Hemat panggilan: th_id BPS = tahun - 1900 (126 = 2026). Coba langsung 3 tahun terakhir.
  const sekarang = new Date().getFullYear();
  const langsung = await ambilBps(['list', 'model', 'data'],
    { var: varId, th: [0, 1, 2].map((n) => String(sekarang - n - 1900)) }, key).catch(() => null);
  if (langsung?.['data-availability'] === 'available' && Object.keys(langsung.datacontent ?? {}).length) {
    const tahun = (langsung.tahun ?? []).map((row) => Number(row.label)).filter(Number.isInteger).sort((a, b) => b - a);
    return petaTabel(meta, langsung, tahun, subjek);
  }
  const daftarTahun = (await ambilSemuaHalaman('th', key, { var: varId }))
    .map((row) => ({ id: String(row.th_id), tahun: Number(row.th) }))
    .filter((row) => /^\d+$/.test(row.id) && Number.isInteger(row.tahun))
    .sort((a, b) => b.tahun - a.tahun);
  if (!daftarTahun.length) return null;
  const lalu = daftarTahun.filter((row) => row.tahun <= sekarang);
  const pilih = (lalu.length ? lalu : daftarTahun).slice(0, MAX_TAHUN);
  const payload = await ambilBps(['list', 'model', 'data'], { var: varId, th: pilih.map((row) => row.id) }, key);
  if (payload['data-availability'] !== 'available') return null;
  return petaTabel(meta, payload, daftarTahun.map((row) => row.tahun), subjek);
}

export async function sync() {
  const key = bacaKunci();
  if (!argumen.dryRun) bacaSupabase();

  const subjek = new Map((await ambilSemuaHalaman('subject', key))
    .map((row) => [Number(row.sub_id), Number(row.subcat_id) || 0]));
  let daftar = await ambilSemuaHalaman('var', key);
  for (const id of VAR_TAMBAHAN) if (!daftar.some((row) => Number(row.var_id) === id)) daftar.push({ var_id: id });
  if (argumen.hanya.length) daftar = daftar.filter((row) => argumen.hanya.includes(String(row.var_id)));
  // Tabel tingkat kabupaten lebih dulu; ratusan tabel per kecamatan/desa menyusul.
  const perWilayah = (meta) => /kecamatan\s+[A-Z]|perdesa|desa\/kelurahan di/i.test(meta.title ?? '') && !/menurut kecamatan/i.test(meta.title ?? '');
  daftar.sort((a, b) => Number(perWilayah(a)) - Number(perWilayah(b)) ||
    Number(!VAR_TAMBAHAN.includes(Number(a.var_id))) - Number(!VAR_TAMBAHAN.includes(Number(b.var_id))));
  console.log(daftar.length + ' tabel akan dibaca, disimpan bertahap per 50 tabel…');

  const rows = [];
  const gagal = [];
  let kosong = 0;
  let tersimpan = 0;
  for (let i = 0; i < daftar.length; i += 50) {
    const hasil = await paralel(daftar.slice(i, i + 50), 2, (meta) => bacaTabel(meta, key, subjek));
    const batch = hasil.filter((item) => item.ok && item.value).map((item) => item.value);
    gagal.push(...hasil.filter((item) => !item.ok));
    kosong += hasil.filter((item) => item.ok && !item.value).length;
    rows.push(...batch);
    if (!argumen.dryRun && batch.length) tersimpan += await upsertSupabase('tabel_statistik', batch, 'var_id', { potongan: 10 });
    console.log(Math.min(i + 50, daftar.length) + '/' + daftar.length + ' dibaca · ' + rows.length + ' berisi data' +
      (argumen.dryRun ? '' : ' · ' + tersimpan + ' tersimpan'));
  }
  for (const item of gagal.slice(0, 10)) console.warn('Peringatan: ' + item.error.message);
  const perRumpun = rows.reduce((acc, row) => ({ ...acc, [row.rumpun]: (acc[row.rumpun] ?? 0) + 1 }), {});
  console.log(rows.length + ' tabel berisi data (' + kosong + ' tanpa data, ' + gagal.length + ' gagal). Per rumpun: ' + JSON.stringify(perRumpun));
  if (!rows.length) throw new Error('Tidak ada tabel yang terbaca.');
  console.log(argumen.dryRun ? 'Uji baca selesai, tidak ada yang disimpan.' : 'Supabase: ' + tersimpan + ' tabel tersimpan/diperbarui.');
  if (gagal.length > daftar.length / 10) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
