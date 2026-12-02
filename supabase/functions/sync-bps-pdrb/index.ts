import { withSupabase } from 'npm:@supabase/server@1';
import { ambilPdrb } from './pdrb.mjs';

export default {
  fetch: withSupabase({ auth: 'secret' }, async (request, ctx) => {
    if (request.method !== 'POST') {
      return Response.json({ ok: false, error: 'Gunakan POST.' }, { status: 405, headers: { Allow: 'POST' } });
    }

    const key = Deno.env.get('BPS_API_KEY')?.trim();
    if (!key) return Response.json({ ok: false, error: 'BPS_API_KEY belum disetel.' }, { status: 500 });

    let rows;
    try {
      rows = await ambilPdrb(key);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal membaca BPS.';
      console.error(message);
      return Response.json({ ok: false, error: message }, { status: 502 });
    }

    const simpan = new URL(request.url).searchParams.get('simpan') === 'true';
    if (simpan) {
      const { error } = await ctx.supabaseAdmin.from('pdrb_adhk_gresik').upsert(rows, { onConflict: 'tahun,sektor_id' });
      if (error) {
        console.error('Upsert PDRB gagal.', error.code);
        return Response.json({ ok: false, error: 'Gagal menyimpan data ke Supabase.' }, { status: 500 });
      }
    }

    const result = {
      ok: true, disimpan: simpan, diperiksa_pada: new Date().toISOString(),
      jumlah_baris: rows.length, total_per_tahun: rows.filter(row => row.sektor_id === 18),
    };
    console.info(JSON.stringify(result));
    return Response.json(result);
  }),
};
