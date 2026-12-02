const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export async function getPertumbuhanEkonomi(signal) {
  if (!projectUrl?.startsWith('https://') || !publishableKey?.startsWith('sb_publishable_')) {
    throw new Error('Periksa URL proyek dan publishable key Supabase di .env.local.');
  }

  const query = [
    'select=reference_year,value,source_title,source_url,published_on,indicators!inner(name,area_name,unit)',
    'indicator_code=eq.pertumbuhan-ekonomi-gresik',
    'order=reference_year.desc',
    'limit=5',
  ].join('&');

  const response = await fetch(projectUrl + '/rest/v1/indicator_values?' + query, {
    headers: { apikey: publishableKey, Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error('Supabase mengembalikan HTTP ' + response.status + '.');
  }

  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Respons Supabase tidak sesuai.');

  const allowedSources = ['https://gresikkab.bps.go.id/', 'https://ppid.gresikkab.go.id/'];
  const validRows = rows.every((row) =>
    typeof row?.value === 'number' && Number.isFinite(row.value) &&
    Number.isInteger(row.reference_year) && row.indicators?.unit === 'persen' &&
    typeof row.source_title === 'string' && typeof row.source_url === 'string' &&
    allowedSources.some((prefix) => row.source_url.startsWith(prefix)),
  );
  if (!validRows) throw new Error('Data indikator belum memiliki format atau sumber yang sesuai.');

  return rows;
}
