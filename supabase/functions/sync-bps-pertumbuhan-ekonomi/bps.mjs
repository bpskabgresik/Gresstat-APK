const root = 'https://webapi.bps.go.id/v1/api/list/model/';
const source = 'https://gresikkab.bps.go.id/id/statistics-table/2/MzgjMg%3D%3D/laju-pertumbuhan-pdrb-kabupaten-gresik-atas-dasar-harga-konstan-menurut-lapangan-usaha.html';
const title = 'Laju Pertumbuhan PDRB Kabupaten Gresik Atas Dasar Harga Konstan 2010 Menurut Lapangan Usaha';

function integer(value) {
  return /^\d+$/.test(String(value));
}

export async function ambilEkonomi(key, fetcher = fetch, now = new Date()) {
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
    if (!response.ok) {
  const tahap = path.startsWith('th/')
    ? 'membaca katalog tahun PDRB'
    : 'mengambil nilai PDRB';

  throw new Error(`HTTP ${response.status} saat ${tahap} (${path}).`);
}
    const result = await response.json().catch(() => null);
    if (result?.status !== 'OK') throw new Error('WebAPI BPS belum memberikan respons data yang valid.');
    return result;
  }

  let page = 1;
  let pages = 1;
  while (page <= pages && periods.size < 6) {
    const data = (await get('th/domain/3525/var/38', 'lang=ind&page=' + page)).data;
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

  const data = { tahun: [], datacontent: {} };

  for (const id of ids) {
    const hasil = await get('data/domain/3525/var/38/th/' + id, 'lang=ind');

    if (hasil['data-availability'] === 'not available') continue;

    const tahun = hasil.tahun?.find((item) => String(item.val) === String(id));
    if (!tahun || !hasil.datacontent) {
      throw new Error('Data PDRB belum lengkap untuk ID tahun ' + id);
    }

    if (!data.var) {
      data.var = hasil.var;
      data.vervar = hasil.vervar;
      data.turvar = hasil.turvar;
      data.turtahun = hasil.turtahun;
    }

    data.tahun.push(tahun);
    Object.assign(data.datacontent, hasil.datacontent);
  }
  const match = (entries, id, label) => Array.isArray(entries) && entries.find((entry) =>
    String(entry.val) === id && entry.label?.trim() === label);
  const variable = match(data.var, '38', title);
  if (variable?.unit?.trim().toLowerCase() !== 'persen' ||
      !match(data.vervar, '18', 'PRODUK DOMESTIK REGIONAL BRUTO') ||
      !match(data.turvar, '0', 'Tidak ada') || !match(data.turtahun, '0', 'Tahun') ||
      !Array.isArray(data.tahun) || !data.datacontent || typeof data.datacontent !== 'object') {
    throw new Error('Dimensi PDRB Gresik di WebAPI belum sesuai.');
  }

  const rows = new Map();
  for (const item of data.tahun) {
    const label = String(item.label).trim();
    const id = periods.get(Number(label));
    if (!/^\d{4}$/.test(label) || id !== String(item.val)) {
      throw new Error('Tahun pada data PDRB berbeda dari katalog BPS.');
    }
    const upstream = data.datacontent['18380' + id + '0'];
    if (upstream == null || upstream === '' || upstream === '-') continue;
    const value = typeof upstream === 'number' || (typeof upstream === 'string' && /^-?\d+(\.\d+)?$/.test(upstream))
      ? Number(upstream)
      : NaN;
    if (!Number.isFinite(value)) throw new Error('Nilai PDRB tidak numerik.');
    const periode = label + '-01-01';
    if (rows.has(periode)) throw new Error('BPS mengembalikan periode ganda.');
    rows.set(periode, { kode: 'ekonomi', periode, nilai: value, url_sumber: source });
  }
  if (!rows.size) throw new Error('WebAPI belum memberikan angka total PDRB.');
  return [...rows.values()].sort((left, right) => left.periode.localeCompare(right.periode));
}
