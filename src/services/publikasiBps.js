const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const numberFormat = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
const subjectsByCatalog = {
  '1102001.3525': ['Kependudukan', 'Ekonomi'],
  '9302021.3525': ['Ekonomi'],
};

export function isNomorPublikasi(value) {
  return typeof value === 'string' && /^\d{5}\.\d{5}$/.test(value);
}

function mapBook(row) {
  const date = new Date(row.tanggal_rilis + 'T00:00:00Z');
  if (
    !isNomorPublikasi(row.nomor_publikasi) || !row.judul || !row.nomor_katalog ||
    !Number.isFinite(date.getTime()) || !Number.isFinite(row.ukuran_mb) ||
    typeof row.url_sumber !== 'string' ||
    !/^https:\/\/gresikkab\.bps\.go\.id\/(?:id|en)\/publication\//.test(row.url_sumber)
  ) {
    throw new Error('Metadata publikasi di Supabase belum lengkap atau tautannya tidak sesuai.');
  }

  return {
    id: row.nomor_publikasi,
    publicationNumber: row.nomor_publikasi,
    title: row.judul,
    catalog: row.nomor_katalog,
    date: dateFormat.format(date),
    year: date.getUTCFullYear(),
    size: numberFormat.format(row.ukuran_mb) + ' MB',
    subjects: subjectsByCatalog[row.nomor_katalog] ?? [],
    summary: row.ringkasan,
    url: row.url_sumber,
  };
}

export async function getPublikasiBps({ bookId, signal } = {}) {
  if (!projectUrl?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Periksa URL dan publishable key Supabase di .env.local.');
  }

  const query = [
    'select=nomor_publikasi,judul,nomor_katalog,tanggal_rilis,ukuran_mb,ringkasan,url_sumber',
    'order=tanggal_rilis.desc,nomor_publikasi.desc',
  ];
  if (isNomorPublikasi(bookId)) query.push('nomor_publikasi=eq.' + bookId);

  const response = await fetch(projectUrl + '/rest/v1/publikasi_bps?' + query.join('&'), {
    headers: { apikey: key, Accept: 'application/json' },
    signal,
  });

  if (!response.ok) throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');
  return rows.map(mapBook);
}
