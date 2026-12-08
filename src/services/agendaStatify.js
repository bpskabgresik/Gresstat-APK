import { getSupabaseConfig } from '../config/api.config';

export async function getAgendaStatify({ signal } = {}) {
  const { url: projectUrl, headers } = getSupabaseConfig('Pengaturan Supabase belum lengkap.');

  const response = await fetch(projectUrl + '/rest/v1/agenda_statify' +
    '?select=id,judul,jenis,mulai,deskripsi,url&order=mulai.asc,id.asc&limit=50', {
    headers,
    signal,
  });
  if (!response.ok) throw new Error('Agenda belum bisa dimuat.');
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Format agenda belum sesuai.');
  return rows.filter((row) => typeof row?.judul === 'string' && Number.isFinite(Date.parse(row.mulai)) &&
    ['Program Kerja', 'Webinar'].includes(row.jenis));
}
