const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

const metrics = [
  { field: 'pdrbAdhk', label: 'PDRB ADHK 2010', unit: 'Miliar rupiah' },
  { field: 'growth', label: 'Pertumbuhan ekonomi', unit: 'Dibanding tahun sebelumnya' },
  { field: 'manufacturing', label: 'Kontribusi industri pengolahan', unit: 'Pangsa PDRB' },
];

export function formatBrsNumber(value, suffix = '') {
  return Number.isFinite(value) ? decimal.format(value) + suffix : '—';
}

function mapRelease(row) {
  const date = new Date(row.tanggal_rilis + 'T00:00:00Z');
  if (
    typeof row.id !== 'string' || !row.id || typeof row.judul !== 'string' ||
    typeof row.ringkasan !== 'string' || !Number.isInteger(row.tahun_data) ||
    !Number.isFinite(date.getTime()) || typeof row.url_sumber !== 'string' ||
    !/^https:\/\/gresikkab\.bps\.go\.id\/(?:id|en)\/pressrelease\//.test(row.url_sumber)
  ) {
    throw new Error('Metadata rilis BRS di Supabase belum sesuai.');
  }

  return {
    id: row.id,
    title: row.judul,
    subjects: /^ekonomi-gresik-\d{4}$/.test(row.id) ? ['Ekonomi'] : [],
    dataYear: row.tahun_data,
    year: date.getUTCFullYear(),
    date: dateFormat.format(date),
    summary: row.ringkasan,
    url: row.url_sumber,
    nominal: row.pdrb_adhb_miliar,
    pdrbAdhk: row.pdrb_adhk_miliar,
    growth: row.pertumbuhan_persen,
    manufacturing: row.pangsa_industri_pengolahan_persen,
  };
}

export function findBrsRelease(releases, releaseId) {
  const id = releaseId === 'brs-pertumbuhan-ekonomi' ? 'ekonomi-gresik-2024' : releaseId;
  return releases.find((release) => release.id === id);
}

export function compareBrs(release, releases) {
  const previousYear = release.dataYear - 1;
  const previous = release.subjects.includes('Ekonomi')
    ? releases.find((entry) => entry.id === 'ekonomi-gresik-' + previousYear && entry.dataYear === previousYear)
    : undefined;

  const rows = metrics
    .filter(({ field }) => Number.isFinite(release[field]) || Number.isFinite(previous?.[field]))
    .map(({ field, label, unit }) => {
      const suffix = field === 'pdrbAdhk' ? '' : '%';
      return {
        label,
        unit,
        current: formatBrsNumber(release[field], suffix),
        previous: formatBrsNumber(previous?.[field], suffix),
      };
    });

  return { rows, previous };
}

export async function getBrsBps({ signal } = {}) {
  if (!projectUrl?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Periksa URL dan publishable key Supabase di .env.local.');
  }

  const columns = [
    'id', 'judul', 'tahun_data', 'tanggal_rilis', 'ringkasan', 'url_sumber',
    'pertumbuhan_persen', 'pdrb_adhb_miliar', 'pdrb_adhk_miliar',
    'pangsa_industri_pengolahan_persen',
  ].join(',');
  const response = await fetch(projectUrl + '/rest/v1/brs_bps?select=' + columns + '&order=tanggal_rilis.desc,id.desc', {
    headers: { apikey: key, Accept: 'application/json' },
    signal,
  });

  if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
  return rows.map(mapRelease);
}
