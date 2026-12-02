const project = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const sourcePattern = /^https:\/\/(?:gresikkab\.bps\.go\.id|infopublik\.id)\//;

export async function getIndikatorStrategis({ bookId, signal } = {}) {
  if (!project?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Periksa pengaturan Supabase GresStat.');
  }

  const query = ['select=kode,periode,nilai,url_sumber,infografis_id'];
  let table = 'indikator_strategis_terkini';
  if (bookId !== undefined) {
    const match = /^(ekonomi|penduduk|ipm|inflasi):(\d{4}-\d{2}-\d{2})$/.exec(bookId);
    if (!match) return [];
    table = 'indikator_strategis_bps';
    query.push('kode=eq.' + match[1], 'periode=eq.' + match[2]);
  }

  const response = await fetch(project + '/rest/v1/' + table + '?' + query.join('&'), {
    headers: { apikey: key, Accept: 'application/json' },
    signal,
  });

  if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.some((row) =>
    !Number.isFinite(row?.nilai) || !/^\d{4}-\d{2}-\d{2}$/.test(row.periode) ||
    !Number.isFinite(Date.parse(row.periode)) || !sourcePattern.test(row.url_sumber)
  )) throw new Error('Data indikator di Supabase belum sesuai.');
  return rows;
}

const rkpdSource = 'https://ppid.gresikkab.go.id/storage/files/3/2026/rkpd_dan_lampiran/Utama_Peraturan_Bupati_Gresik_Nomor_66_Tahun_2025_tentang_Rencana_Kerja_Pemerintah_Daerah_Kabupaten_Gresik_Tahun_2026.pdf';

const historicalSnapshot = [
  [2020, -3.68], [2021, 3.79], [2022, 7.38], [2023, 4.62],
].map(([reference_year, value]) => ({ reference_year, value, source_url: rkpdSource }));

export function susunGrafikEkonomi(history = [], current) {
  const points = new Map(
    [...historicalSnapshot, ...history].map((row) => [row.reference_year, row]),
  );
  if (current) {
    const year = Number(current.periode.slice(0, 4));
    points.set(year, { reference_year: year, value: current.nilai, source_url: current.url_sumber });
  }
  return [...points.values()].sort((a, b) => b.reference_year - a.reference_year).slice(0, 5);
}

export async function getRiwayatEkonomi({ signal } = {}) {
  if (!project?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Periksa pengaturan Supabase GresStat.');
  }

  const headers = { apikey: key, Accept: 'application/json' };
  async function read(path) {
    const res = await fetch(project + '/rest/v1/' + path, { headers, signal });
    if (!res.ok) throw new Error('Riwayat tidak bisa dimuat (HTTP ' + res.status + ').');
    const rows = await res.json();
    if (!Array.isArray(rows)) throw new Error('Format riwayat tidak sesuai.');
    return rows;
  }
  const [legacy, synced] = await Promise.allSettled([
    read('indicator_values?select=reference_year,value,source_url&indicator_code=eq.pertumbuhan-ekonomi-gresik&order=reference_year.desc&limit=5'),
    read('indikator_strategis_bps?select=periode,nilai,url_sumber&kode=eq.ekonomi&order=periode.desc&limit=5'),
  ]);
  if (legacy.status === 'rejected' && synced.status === 'rejected') throw synced.reason;

  return [
    ...(legacy.value ?? []),
    ...(synced.value ?? []).map((row) => ({
      reference_year: Number(row?.periode?.slice(0, 4)), value: row?.nilai, source_url: row?.url_sumber,
    })),
  ].filter((row) => Number.isInteger(row?.reference_year) && Number.isFinite(row.value) &&
    /^https:\/\/(?:gresikkab\.bps\.go\.id|ppid\.gresikkab\.go\.id)\//.test(row.source_url));
}
