const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const sourcePattern = /^https:\/\/gresikkab\.bps\.go\.id\/(?:id|en)\/(?:infographic(?:[/?#]|$)|pressrelease\/)/;
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

function getImageUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password) return null;

    const isBps = url.hostname === 'bps.go.id' || url.hostname.endsWith('.bps.go.id');
    const isPublicStorage = projectUrl && url.origin === new URL(projectUrl).origin &&
      url.pathname.startsWith('/storage/v1/object/public/');
    return isBps || isPublicStorage ? url.href : null;
  } catch {
    return null;
  }
}

function mapInfographic(row) {
  const date = new Date(row.tanggal_rilis + 'T00:00:00Z');
  if (
    typeof row.id !== 'string' || !idPattern.test(row.id) || !row.judul || !row.topik ||
    !Number.isInteger(row.tahun_data) || !Number.isFinite(date.getTime()) ||
    typeof row.ringkasan !== 'string' || typeof row.url_sumber !== 'string' ||
    !sourcePattern.test(row.url_sumber)
  ) {
    throw new Error('Metadata infografis di Supabase belum sesuai.');
  }

  return {
    id: row.id,
    title: row.judul,
    subjects: [row.topik],
    tag: row.topik,
    dataYear: row.tahun_data,
    releaseYear: date.getUTCFullYear(),
    date: dateFormat.format(date),
    summary: row.ringkasan,
    url: row.url_sumber,
    imageUrl: getImageUrl(row.url_gambar),
  };
}

export async function getInfografisBps({ bookId, signal } = {}) {
  if (!projectUrl?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Periksa URL dan publishable key Supabase di .env.local.');
  }

  const query = [
    'select=id,judul,topik,tahun_data,tanggal_rilis,ringkasan,url_sumber,url_gambar',
    'order=tanggal_rilis.desc,id.desc',
  ];
  if (bookId !== undefined) {
    if (typeof bookId !== 'string' || !idPattern.test(bookId)) return [];
    query.push('id=eq.' + bookId);
  }

  const response = await fetch(projectUrl + '/rest/v1/infografis_bps?' + query.join('&'), {
    headers: { apikey: key, Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
  return rows.map(mapInfographic);
}
