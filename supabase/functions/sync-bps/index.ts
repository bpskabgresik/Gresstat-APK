import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const BPS_KEY = Deno.env.get('BPS_WEBAPI_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const BPS_BASE = 'https://webapi.bps.go.id/v1/api';
const DOMAIN = '3525';

const INDIKATOR_CONFIG: Record<string, any> = {
  ekonomi: {
    kode: 'ekonomi',
    sourceUrl: 'https://gresikkab.bps.go.id/id/statistics-table/2/MzgjMg%3D%3D/laju-pertumbuhan-pdrb-kabupaten-gresik-atas-dasar-harga-konstan-menurut-lapangan-usaha.html',
    variable: { id: '38', label: 'Laju Pertumbuhan PDRB Kabupaten Gresik Atas Dasar Harga Konstan 2010 Menurut Lapangan Usaha' },
    geography: { id: '18', label: 'PRODUK DOMESTIK REGIONAL BRUTO' },
    measure: { id: '0', label: 'Tidak ada' },
    allYear: { id: '0', label: 'Tahun' },
    jumlahTahun: 6,
  },
  penduduk: {
    kode: 'penduduk',
    sourceUrl: 'https://gresikkab.bps.go.id/id/statistics-table/2/MjgjMg%3D%3D/proyeksi-penduduk-2020-2035.html',
    variable: { id: '28', label: 'Proyeksi Penduduk 2020-2035 (Perempuan+Laki-Laki)' },
    geography: { id: '17', label: 'Jumlah' },
    measure: { id: '0', label: 'Tidak ada' },
    allYear: { id: '0', label: 'Tahun' },
    jumlahTahun: 3,
    skala: 1000,
  },
  ipm: {
    kode: 'ipm',
    sourceUrl: 'https://gresikkab.bps.go.id/id/statistics-table/2/ODMjMg%3D%3D/indeks-pembangunan-manusia.html',
    variable: { id: '83', label: 'Indeks Pembangunan Manusia' },
    geography: { id: '1', label: 'Kabupaten Gresik' },
    measure: { id: '0', label: 'Tidak ada' },
    allYear: { id: '0', label: 'Tahun' },
    jumlahTahun: 6,
  },
  inflasi: {
    kode: 'inflasi',
    sourceUrl: 'https://gresikkab.bps.go.id/id/statistics-table/2/NDE0IzI%3D/tingkat-inflasi-year-on-year--y-on-y--menurut-kelompok-pengeluaran.html',
    variable: { id: '414', label: 'Tingkat Inflasi Year on Year (y-on-y) menurut Kelompok Pengeluaran' },
    geography: { id: '0', label: 'Umum' },
    measure: { id: '661', label: 'Inflasi' },
    allYear: { id: '0', label: 'Tahun' },
    jumlahTahun: 3,
  },
};

function buildBpsUrl(segments: string[], params: Record<string, string | string[]>) {
  if (!BPS_KEY) throw new Error('BPS_WEBAPI_KEY belum diatur di Edge Function secret.');
  const path = [...segments, 'domain', DOMAIN];
  for (const [name, value] of Object.entries(params ?? {})) {
    const vals = Array.isArray(value) ? value : [value];
    for (const v of vals) {
      path.push(name, v);
    }
  }
  path.push('key', BPS_KEY);
  const encoded = path.map((part) => encodeURIComponent(part).replace(/%3B/gi, ';'));
  return BPS_BASE + '/' + encoded.join('/') + '?lang=ind';
}

async function fetchBps(segments: string[], params: Record<string, string | string[]>) {
  const url = buildBpsUrl(segments, params);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`BPS API HTTP ${res.status}`);
  return res.json();
}

function find(dimension: any[], id: string) {
  return dimension?.find((entry: any) => String(entry.val) === id);
}

function parseDeret(payload: any, cfg: any) {
  const { variables, vervar, turvar, tahun, turtahun, datacontent } = payload;

  if (!find(variables, cfg.variable.id)) throw new Error('Variabel tidak ditemukan');
  if (!find(vervar, cfg.geography.id)) throw new Error('Wilayah tidak ditemukan');
  if (!find(turvar, cfg.measure.id)) throw new Error('Satuan ukuran tidak ditemukan');

  const entries: any[] = [];
  const today = new Date().toISOString().slice(0, 10);

  const months = ['januari', 'februari', 'maret', 'april', 'mei', 'juni', 'juli', 'agustus', 'september', 'oktober', 'november', 'desember'];

  const availableYears = tahun.filter((y: any) => /^(19|20)\d{2}$/.test(String(y.label)))
    .sort((a: any, b: any) => Number(b.label) - Number(a.label))
    .slice(0, cfg.jumlahTahun);

  for (const year of availableYears) {
    const periods = cfg.kode === 'inflasi' ? turtahun : [find(turtahun, cfg.allYear.id)];

    for (const period of periods) {
      let month = 1;
      if (cfg.kode === 'inflasi') {
        month = months.indexOf(String(period.label).trim().toLowerCase()) + 1;
        if (!month) continue;
      }

      const key = cfg.geography.id + cfg.variable.id + cfg.measure.id + year.val + period.val;
      const raw = datacontent[key];

      if (typeof raw !== 'number' && (typeof raw !== 'string' || !/^-?\d+(?:\.\d+)?$/.test(raw))) continue;

      const skala = Number(cfg.skala ?? 1);
      const nilai = cfg.kode === 'penduduk' ? Math.round(Number(raw) * skala) : Number(raw) * skala;
      const periode = year.label + '-' + String(month).padStart(2, '0') + '-01';

      if (periode > today) continue;

      entries.push({
        kode: cfg.kode,
        periode,
        nilai,
        url_sumber: cfg.sourceUrl,
      });
    }
  }

  return entries;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
    });
  }

  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return new Response(JSON.stringify({ error: 'Unauthorized: token tidak tersedia' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const token = authHeader.replace('Bearer ', '');
  const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_KEY);

  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized: token tidak valid' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  let body: { indikator?: string };
  try {
    body = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const requested = body.indikator || 'semua';
  const codes = requested === 'semua'
    ? Object.keys(INDIKATOR_CONFIG)
    : [requested];

  const results: Record<string, any> = {};

  for (const kode of codes) {
    const cfg = INDIKATOR_CONFIG[kode];
    if (!cfg) {
      results[kode] = { success: false, error: 'Indikator tidak diketahui' };
      continue;
    }

    try {
      const payload = await fetchBps(['list', 'model', 'data'], {
        var: cfg.variable.id,
        th: ['latest'],
      });

      if (payload['data-availability'] !== 'available') {
        results[kode] = { success: false, error: 'Data tidak tersedia di WebAPI BPS' };
        continue;
      }

      const rows = parseDeret(payload, cfg);

      if (rows.length === 0) {
        results[kode] = { success: false, error: 'Tidak ada baris data yang valid' };
        continue;
      }

      const { error: rpcError } = await supabase.rpc('sinkron_indikator_bps', {
        data_bps: rows,
      });

      if (rpcError) throw rpcError;

      results[kode] = { success: true, rows: rows.length };
    } catch (err: any) {
      results[kode] = { success: false, error: err.message || 'Terjadi kesalahan' };
    }
  }

  const allSuccess = Object.values(results).every((r: any) => r.success);

  return new Response(JSON.stringify({
    success: allSuccess,
    results,
  }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    },
  });
});