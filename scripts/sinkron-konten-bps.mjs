// Sinkron berita, publikasi, dan infografis BPS Kabupaten Gresik: WebAPI BPS → Supabase.
//   node scripts/sinkron-konten-bps.mjs --dry-run                 # hanya baca WebAPI
//   node scripts/sinkron-konten-bps.mjs                           # baca lalu simpan
//   node scripts/sinkron-konten-bps.mjs --hanya=berita,infografis # sebagian saja
// Butuh BPS_WEBAPI_KEY, dan untuk menyimpan: SUPABASE_URL + SUPABASE_SECRET_KEY.
import { pathToFileURL } from 'node:url';
import {
  ambilBps, ambilSemuaHalaman, argumen, bacaKunci, bacaSupabase, htmlKeTeks, paralel, slug,
  ukuranMb, upsertSupabase, urlWebApi,
} from './lib/bps.mjs';

const WEB = 'https://gresikkab.bps.go.id/id';
const tanggal = (value) => (/^\d{4}-\d{2}-\d{2}/.test(value ?? '') ? value.slice(0, 10) : null);
const jalurTanggal = (value) => value.replaceAll('-', '/');

export function petaBerita(row, detail) {
  const newsId = Number(row?.news_id);
  const rilis = tanggal(row?.rl_date);
  const judul = String(row?.title ?? '').replace(/\s+/g, ' ').trim();
  if (!Number.isSafeInteger(newsId) || newsId <= 0 || !rilis || !judul) return null;
  return {
    news_id: newsId,
    judul,
    kategori: String(row.newscat_name ?? detail?.newscat_name ?? '').trim() || 'Berita',
    isi: htmlKeTeks(detail?.news ?? row.news),
    tanggal_rilis: rilis,
    url_gambar: urlWebApi(row.picture ?? detail?.picture),
    url_sumber: WEB + '/news/' + jalurTanggal(rilis) + '/' + newsId + '/' + slug(judul) + '.html',
  };
}

export function petaPublikasi(row) {
  const pubId = String(row?.pub_id ?? '');
  const rilis = tanggal(row?.rl_date);
  const judul = String(row?.title ?? '').replace(/\s+/g, ' ').trim();
  if (!/^[0-9a-f]{24}$/.test(pubId) || !rilis || !judul) return null;
  const updated = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(row.updt_date ?? '')
    ? row.updt_date.replace(' ', 'T') + '+07:00' : null;
  return {
    pub_id: pubId,
    judul,
    nomor_katalog: typeof row.kat_no === 'string' && row.kat_no.trim() ? row.kat_no.trim() : null,
    issn: typeof row.issn === 'string' && row.issn.trim() ? row.issn.trim() : null,
    ringkasan: htmlKeTeks(row.abstract),
    tanggal_rilis: rilis,
    diperbarui: updated,
    url_sampul: urlWebApi(row.cover),
    url_pdf: urlWebApi(row.pdf),
    ukuran_mb: ukuranMb(row.size),
    url_sumber: WEB + '/publication/' + jalurTanggal(rilis) + '/' + pubId + '/' + slug(judul) + '.html',
  };
}

export function petaInfografis(row) {
  const infId = Number(row?.inf_id);
  const rilis = tanggal(row?.date);
  // Judul WebAPI kadang berakhiran "(1)2026-10-01": buang sisa nama berkas itu.
  const judul = String(row?.title ?? '').replace(/\s*\(\d+\)\s*\d{4}-\d{2}-\d{2}\s*$/, '').replace(/\s+/g, ' ').trim();
  if (!Number.isSafeInteger(infId) || infId <= 0 || !judul) return null; // tanggal boleh kosong
  return {
    inf_id: infId,
    judul,
    ringkasan: htmlKeTeks(row.desc),
    kategori: Number.isInteger(row.category) ? row.category : null,
    tanggal_rilis: rilis,
    url_gambar: urlWebApi(row.img),
    url_unduh: urlWebApi(row.dl),
    url_sumber: WEB + '/infographic?id=' + infId,
  };
}

async function sinkronBerita(key) {
  const daftar = await ambilSemuaHalaman('news', key);
  // Daftar hanya memuat ±400 karakter isi; ambil isi lengkap per berita.
  const hasil = await paralel(daftar, 2, async (row) =>
    petaBerita(row, (await ambilBps(['view', 'model', 'news'], { id: row.news_id }, key)).data));
  const gagal = hasil.filter((item) => !item.ok);
  if (gagal.length) console.warn('Peringatan: ' + gagal.length + ' berita gagal dibaca lengkap, memakai cuplikan daftar.');
  return hasil.map((item, index) => (item.ok ? item.value : petaBerita(daftar[index]))).filter(Boolean);
}

const jenis = {
  berita: { tabel: 'rilis_berita', kunci: 'news_id', ambil: sinkronBerita },
  publikasi: { tabel: 'rilis_publikasi', kunci: 'pub_id', ambil: async (key) => (await ambilSemuaHalaman('publication', key)).map(petaPublikasi).filter(Boolean) },
  infografis: { tabel: 'rilis_infografis', kunci: 'inf_id', ambil: async (key) => (await ambilSemuaHalaman('infographic', key)).map(petaInfografis).filter(Boolean) },
};

export async function sync() {
  const key = bacaKunci();
  if (!argumen.dryRun) bacaSupabase();
  const pilihan = argumen.hanya.length ? argumen.hanya : Object.keys(jenis);
  let gagal = false;
  for (const nama of pilihan) {
    const cfg = jenis[nama];
    if (!cfg) throw new Error('Jenis tidak dikenal: ' + nama + ' (pilih: ' + Object.keys(jenis).join(', ') + ')');
    try {
      const rows = await cfg.ambil(key);
      if (!rows.length) throw new Error('WebAPI tidak mengembalikan ' + nama + '.');
      rows.sort((a, b) => (b.tanggal_rilis ?? '').localeCompare(a.tanggal_rilis ?? ''));
      console.log(nama + ': ' + rows.length + ' dibaca. Terbaru ' + rows[0].tanggal_rilis + ' · ' + rows[0].judul.slice(0, 80));
      if (!argumen.dryRun) console.log(nama + ': ' + (await upsertSupabase(cfg.tabel, rows, cfg.kunci)) + ' tersimpan/diperbarui.');
    } catch (error) {
      gagal = true;
      console.error(nama + ': ' + error.message);
    }
  }
  if (argumen.dryRun) console.log('Uji baca selesai, tidak ada yang disimpan.');
  if (gagal) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
