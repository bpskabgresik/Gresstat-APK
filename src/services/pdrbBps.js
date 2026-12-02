export async function getPdrbBps({ signal } = {}) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) throw new Error('Konfigurasi Supabase belum lengkap.');
  const query = 'select=tahun,sektor_id,lapangan_usaha,nilai_miliar_rp,status_angka&order=tahun.desc,sektor_id.asc&limit=90';
  const response = await fetch(url + '/rest/v1/pdrb_adhk_gresik?' + query, {
    headers: { apikey: key, Accept: 'application/json' }, signal,
  });
  if (!response.ok) throw new Error('Tabel PDRB gagal dimuat (HTTP ' + response.status + ').');
  return await response.json();
}

export function susunPdrb(records) {
  if (!Array.isArray(records)) throw new Error('Format tabel PDRB belum sesuai.');
  if (!records.length) return null;
  const periods = new Map();
  for (const record of records) {
    const { tahun, sektor_id, lapangan_usaha, nilai_miliar_rp, status_angka } = record;
    if (!Number.isInteger(tahun) || !Number.isInteger(sektor_id) || sektor_id < 1 ||
        sektor_id > 18 || !lapangan_usaha?.trim() || !Number.isFinite(nilai_miliar_rp)) {
      throw new Error('Ada baris PDRB yang belum valid.');
    }
    if (!periods.has(tahun)) periods.set(tahun, new Map());
    const sectors = periods.get(tahun);
    if (sectors.has(sektor_id)) throw new Error('Ada baris sektor ganda.');
    sectors.set(sektor_id, { nama: lapangan_usaha, nilai: nilai_miliar_rp, status: status_angka });
  }
  const tahun = [...periods.keys()].sort((a, b) => a - b);
  for (const year of tahun) {
    if (periods.get(year).size !== 18) throw new Error('Tabel tahun ' + year + ' belum lengkap.');
  }
  const latest = periods.get(tahun[tahun.length - 1]);
  const sectors = Array.from({ length: 18 }, (_, index) => ({
    id: index + 1,
    nama: latest.get(index + 1).nama,
    nilai: tahun.map(year => periods.get(year).get(index + 1).nilai),
  }));
  return { tahun, baris: sectors.slice(0, 17), total: sectors[17],
    status: tahun.map(year => periods.get(year).get(18).status || '') };
}

export function buatCsv({ tahun, baris, total, status }) {
  const cells = [
    ['Lapangan usaha (miliar rupiah, ADHK 2010)', ...tahun],
    ...[...baris, total].map(row => [row.nama, ...row.nilai.map(n => n.toFixed(2).replace('.', ','))]),
    ['Status angka BPS', ...status],
  ];
  return '\uFEFF' + cells.map(row => row.map(cell =>
    '"' + String(cell).replace(/"/g, '""') + '"').join(';')).join('\r\n');
}
