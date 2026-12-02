const root = 'https://webapi.bps.go.id/v1/api/list/model/';
const source = 'https://gresikkab.bps.go.id/id/statistics-table/2/NDE0IzI%3D/tingkat-inflasi-year-on-year--y-on-y--menurut-kelompok-pengeluaran.html';
const title = 'Tingkat Inflasi Year on Year (y-on-y) menurut Kelompok Pengeluaran';

function integer(value) {
  return /^\d+$/.test(String(value));
}

export async function ambilInflasi(key, fetcher = fetch, now = new Date()) {
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: 'Asia/Jakarta' }).format(now));
  const firstYear = year - 2;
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
  while (page <= pages && periods.size < 3) {
    const data = (await get('th/domain/3525/var/414', 'lang=ind&page=' + page)).data;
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

  const match = (entries, id, label) => Array.isArray(entries) && entries.some((entry) =>
    String(entry.val) === id && entry.label?.trim() === label);
  const rows = [];
  for (const [calendarYear, id] of periods) {
    const data = await get('data/domain/3525/var/414/th/' + id, 'lang=ind');
    if (data['data-availability'] === 'not available') continue;
    const variable = data.var?.find(v => String(v.val) === '414');
    if (variable?.label?.trim().toLowerCase() !== title.toLowerCase() ||
        variable?.unit?.trim().toLowerCase() !== 'persen' ||
        !match(data.vervar,'0','Umum') || !match(data.turvar,'661','Inflasi') ||
        !match(data.tahun,id,String(calendarYear)) || !Array.isArray(data.turtahun) || !data.datacontent) {
      throw new Error('Dimensi inflasi berbeda untuk tahun ' + calendarYear);
    }
    const seen = new Set();
    for (const period of data.turtahun) {
      const month = Number(period.val);
      if (month === 13) continue;
      if (!Number.isInteger(month) || month < 1 || month > 12 || seen.has(month)) {
        throw new Error('Periode inflasi bulanan tidak valid.');
      }
      seen.add(month);
      const raw = data.datacontent['0414661' + id + month];
      if (raw == null || raw === '' || raw === '-') continue;
      if (!(typeof raw === 'number' || (typeof raw === 'string' && /^-?\d+(\.\d+)?$/.test(raw))) ||
          !Number.isFinite(Number(raw))) throw new Error('Nilai inflasi tidak valid.');
      rows.push({kode:'inflasi', periode:calendarYear + '-' + String(month).padStart(2,'0') + '-01',
        nilai:Number(raw), url_sumber:source});
    }
  }
  if (!rows.length) throw new Error('WebAPI belum memberikan angka inflasi umum.');
  return rows.sort((left, right) => left.periode.localeCompare(right.periode));
}
