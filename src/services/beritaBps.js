const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const newsIdPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const newsUrlPattern = /^https:\/\/gresikkab\.bps\.go\.id\/id\/news\/\d{4}\/\d{2}\/\d{2}\/\d+\/[^/?#]+\.html$/;
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

function mapNews(row) {
  const date = new Date(row.tanggal_rilis + 'T00:00:00Z');
  if (!newsIdPattern.test(row.id) || !newsUrlPattern.test(row.url_sumber) ||
      !Number.isFinite(date.getTime())) {
    throw new Error('Metadata berita di Supabase belum sesuai.');
  }

  return {
    id: row.id,
    title: row.judul,
    category: row.kategori,
    summary: row.ringkasan,
    date: dateFormat.format(date),
    url: row.url_sumber,
  };
}

export async function getBeritaBps({ bookId, signal } = {}) {
  if (!projectUrl?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Periksa URL dan publishable key Supabase di .env.local.');
  }

  const query = [
    'select=id,judul,kategori,tanggal_rilis,ringkasan,url_sumber',
    'order=tanggal_rilis.desc,id.desc',
  ];

  if (bookId !== undefined) {
    if (typeof bookId !== 'string' || !newsIdPattern.test(bookId)) return [];
    query.push('id=eq.' + bookId);
  }

  const response = await fetch(projectUrl + '/rest/v1/berita_bps?' + query.join('&'), {
    headers: { apikey: key, Accept: 'application/json' },
    signal,
  });

  if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
  return rows.map(mapNews);
}
