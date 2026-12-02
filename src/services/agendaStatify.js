const projectUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '');
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export async function getAgendaStatify({ signal } = {}) {
  if (!projectUrl?.startsWith('https://') || !key?.startsWith('sb_publishable_')) {
    throw new Error('Pengaturan Supabase belum lengkap.');
  }

  const response = await fetch(projectUrl + '/rest/v1/agenda_statify' +
    '?select=id,judul,jenis,mulai,deskripsi,url&order=mulai.asc,id.asc&limit=50', {
    headers: { apikey: key, Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error('Agenda belum bisa dimuat.');
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Format agenda belum sesuai.');
  return rows.filter((row) => typeof row?.judul === 'string' && Number.isFinite(Date.parse(row.mulai)) &&
    ['Program Kerja', 'Webinar'].includes(row.jenis));
}
