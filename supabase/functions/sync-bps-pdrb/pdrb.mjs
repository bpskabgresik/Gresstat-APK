const root = 'https://webapi.bps.go.id/v1/api/list/model/';
const title = 'PDRB Kabupaten Gresik Atas Dasar Harga Konstan 2010 Menurut Lapangan Usaha';

function integer(value) {
  return /^\d+$/.test(String(value));
}

export async function ambilPdrb(key, fetcher = fetch, now = new Date()) {
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Jakarta' }).format(now));
  const firstYear = year - 5;
  const budget = AbortSignal.timeout(65000);
  const periods = new Map();
  const keyPath = '/key/' + encodeURIComponent(key);

  async function get(path, query) {
    let response;
    try {
      response = await fetcher(root + path + keyPath + '?' + query, {
        redirect: 'error', signal: AbortSignal.any([budget, AbortSignal.timeout(15000)]),
      });
    } catch {
      throw new Error('Koneksi ke WebAPI BPS gagal.');
    }
    if (!response.ok) throw new Error('HTTP ' + response.status + ' pada ' + path);
    const result = await response.json().catch(() => null);
    if (result?.status !== 'OK') throw new Error('Respons BPS belum valid pada ' + path);
    return result;
  }

  let page = 1;
  let pages = 1;
  while (page <= pages && periods.size < 6) {
    const data = (await get('th/domain/3525/var/36', 'lang=ind&page=' + page)).data;
    const listedPages = Number(data?.[0]?.pages);
    const entries = data?.[1];
    if (!Number.isSafeInteger(listedPages) || listedPages < 1 || !Array.isArray(entries)) {
      throw new Error('Format katalog tahun BPS berubah.');
    }
    pages = listedPages;
    for (const entry of entries) {
      const label = String(entry.th).trim();
      if (!/^\d{4}$/.test(label) || !integer(entry.th_id)) continue;
      const value = Number(label);
      if (value < firstYear || value > year) continue;
      const id = String(entry.th_id);
      if (periods.has(value) && periods.get(value) !== id) throw new Error('ID tahun BPS ambigu.');
      periods.set(value, id);
    }
    page++;
  }

  if (!periods.size) throw new Error('Tidak ada ID tahun terbaru di katalog BPS.');
  const ids = [...new Set(periods.values())];
  if (ids.length !== periods.size) throw new Error('ID tahun BPS tidak unik.');

  const rows = [];
  for (const [tahun, id] of periods) {
    const data = await get('data/domain/3525/var/36/th/' + id, 'lang=ind');
    if (data['data-availability'] === 'not available') continue;
    rows.push(...bacaTahun(data, tahun, id));
  }
  if (!rows.length) throw new Error('Angka PDRB belum tersedia.');
  return rows;
}

export function bacaTahun(data, tahun, id) {
  const variable = data.var?.find(v => String(v.val) === '36');
  const has = (list, val, label) => Array.isArray(list) && list.some(v =>
    String(v.val) === String(val) && v.label?.trim() === label);
  if (variable?.label?.trim() !== title || variable.unit?.trim() !== 'Miliar Rupiah' ||
      !has(data.tahun, id, String(tahun)) || !has(data.turtahun, 0, 'Tahun') ||
      !has(data.turvar, 0, 'Tidak ada') || data.labelvervar !== 'Lapangan Usaha' ||
      !has(data.vervar, 18, 'PRODUK DOMESTIK REGIONAL BRUTO')) {
    throw new Error('Periksa metadata BPS untuk ' + tahun);
  }
  const labels = new Map(data.vervar.map(v => [Number(v.val), v.label?.trim()]));
  if (labels.size !== 18 || data.vervar.length !== 18) throw new Error('Daftar sektor berubah untuk ' + tahun);
  const notes = String(variable.def ?? '').replace(/<[^>]+>/g, ' ');
  const status = notes.match(new RegExp('Tahun\\s+' + tahun + '\\s*:\\s*(Angka\\s+(?:Sangat\\s+)?Sementara|Angka\\s+Tetap)', 'i'))?.[1] ?? null;
  return Array.from({length: 18}, (_, index) => {
    const sektor_id = index + 1;
    const lapangan_usaha = labels.get(sektor_id);
    const raw = data.datacontent?.[sektor_id + '360' + id + '0'];
    const value = typeof raw === 'number' || (typeof raw === 'string' && /^-?\d+(\.\d+)?$/.test(raw)) ? Number(raw) : NaN;
    if (!lapangan_usaha || !Number.isFinite(value)) throw new Error('PDRB belum lengkap untuk ' + tahun + ', sektor ' + sektor_id);
    return { tahun, sektor_id, lapangan_usaha, nilai_miliar_rp: value, status_angka: status };
  });
}
