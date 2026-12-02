import { simdasi } from './sumber.mjs';
import { fetchSheet, readWorkbook } from './lembar.ts';
import { matriks, variableId } from './matriks.mjs';
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'apikey, authorization, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};
const models = {
  kelompok: 'subcatcsa', subjek: 'subjectcsa', tabel: 'tablestatistic', detail: 'tablestatistic',
};
function json(body: unknown, status = 200) {
  return Response.json(body, {status, headers});
}
function plain(value: unknown) {
  return String(value ?? '').replace(/<[^>]+>/g, '').trim();
}
function excelLink(value: unknown) {
  try {
    const u = new URL(String(value));
    if (u.protocol === 'https:' && /(^|\.)bps\.go\.id$/i.test(u.hostname) &&
        !u.searchParams.has('key') && !u.pathname.includes('/key/')) return u.href;
  } catch {}
  return null;
}
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, {headers});
  if (req.method !== 'GET') return json({error:'Gunakan GET.'}, 405);
  const query = new URL(req.url).searchParams;
  const mode = query.get('mode') || 'kelompok';
  if (!Object.hasOwn(models, mode)) return json({error:'Pilihan tidak dikenal.'}, 400);
  const id = query.get('id') || '';
  const page = query.get('page') || '1';
  if (!/^[1-9]\d{0,4}$/.test(page) ||
      (['subjek','tabel'].includes(mode) && !/^\d{1,9}$/.test(id)) ||
      (mode === 'detail' && (!id || id.length > 1024 || /[\s\x00-\x1f]/.test(id)))) {
    return json({error:'Parameter katalog tidak valid.'}, 400);
  }
  const key = Deno.env.get('BPS_API_KEY');
  if (!key) return json({error:'BPS_API_KEY belum diatur.'}, 503);
  const url = new URL('https://webapi.bps.go.id/v1/api/' + (mode === 'detail' ? 'view' : 'list'));
  url.search = new URLSearchParams({domain:'3525', lang:'ind', model:models[mode as keyof typeof models], key}).toString();
  if (mode !== 'detail') url.searchParams.set('page', page);
  if (mode === 'subjek') url.searchParams.set('subcat', id);
  if (mode === 'tabel') url.searchParams.set('subject', id);
  if (mode === 'detail') url.searchParams.set('id', id);
  async function readBps(target: URL) {
    const res = await fetch(target, {signal:AbortSignal.timeout(16000), redirect:'error'});
    if (!res.ok) throw Error('HTTP ' + res.status);
    const payload = await res.json();
    const simdasiData = target.pathname.includes('/datasource/simdasi/') && Array.isArray(payload.data) && payload.data[1]?.data;
    if (!simdasiData && String(payload.status).toUpperCase() !== 'OK') throw Error('Status BPS');
    return payload;
  }
  if (mode === 'detail') {
    let detail;
    try { detail = await readBps(url); } catch { /* Try the underlying series below. */ }
    const d = detail?.data;
    const matrix = matriks(d || {}) || matriks(detail || {});
    const base = {date:plain(d?.updt_date ?? detail?.updt_date),excel:excelLink(d?.excel ?? detail?.excel)};
    const series = variableId(id);
    if (!series) {
      if (matrix) return json({...base,matrix});
      const year=query.get('year');
      if (query.get('source')==='3') {
        try {
          const result=await simdasi(readBps,key!,query.get('title'),query.get('subject'),year);
          if (result) return json({...base,...result});
        } catch { /* Other official representations may still be available. */ }
      }
      let rawId='';
      try { rawId=/^(\d+)#1$/.exec(atob(decodeURIComponent(id)))?.[1] || ''; } catch {}
      let staticData=d;
      if (rawId && !d?.table && !d?.content && !base.excel) {
        const target=new URL('https://webapi.bps.go.id/v1/api/view');
        target.search=new URLSearchParams({domain:'3525',model:'statictable',id:rawId,key:key!,lang:'ind'}).toString();
        try { staticData=(await readBps(target)).data; } catch {}
      }
      const officialFile=base.excel || excelLink(staticData?.excel);
      const html=[staticData?.table,staticData?.content,staticData?.table_content,staticData?.html]
        .find(v=>typeof v==='string' && /<table\b/i.test(v));
      if (html && html.length <= 5000000) {
        try { const result=await readWorkbook(html,year); if(result) return json({...base,...result}); } catch {}
      }
      if (officialFile) {
        try { const result=await readWorkbook(await fetchSheet(officialFile),year);
          if(result) return json({...base,excel:officialFile,...result});
        } catch {}
      }
      return json({...base,excel:officialFile,matrix:null,reason:'Isi tabel ini belum dapat dibaca dari respons BPS.'});
    }
    const make = (path:string) => new URL('https://webapi.bps.go.id/v1/api/list/model/' + path + '/key/' + encodeURIComponent(key!) + '?lang=ind');
    try {
      const years: {id:string,label:string}[] = [];
      let page = 1;
      let pages;
      do {
        const catalog = make('th/domain/3525/var/' + series);
        catalog.searchParams.set('page',String(page));
        const listed = (await readBps(catalog)).data;
        if (!Array.isArray(listed?.[1])) throw Error();
        for (const entry of listed[1]) {
          if (/^\d+$/.test(String(entry.th_id))) years.push({id:String(entry.th_id),label:plain(entry.th)});
        }
        pages = Number(listed[0]?.pages) || 1;
        page++;
      } while (page <= pages);
      years.sort((a,b)=>b.label.localeCompare(a.label,undefined,{numeric:true}));
      const yearId = query.get('year') || years[0]?.id;
      if (!years.some(y=>y.id===yearId)) throw Error();
      const values = await readBps(make('data/domain/3525/var/' + series + '/th/' + yearId));
      const selected = matriks(values);
      if (selected) return json({...base,matrix:selected,years,selected:yearId});
    } catch { /* Fall back to detail only when it contains the requested period. */ }
    return json({...base,matrix:query.has('year') ? null : matrix});
  }
  try {
    const response = await fetch(url, {signal:AbortSignal.timeout(18000), redirect:'error'});
    if (!response.ok) return json({error:'BPS mengembalikan HTTP ' + response.status}, 502);
    const body = await response.json();
    if (String(body.status).toUpperCase() !== 'OK') return json({error:'Permintaan belum dapat dilayani BPS.'}, 502);
    const d = body.data;
      if (body['data-availability'] === 'not available') return json({items:[],pages:1});
      if (!Array.isArray(d?.[1])) throw Error();
      const field = mode === 'kelompok' ? 'subcat_id' : mode === 'subjek' ? 'sub_id' : 'id';
      const items = d[1].map((row: Record<string, unknown>) => {
        if (row[field] == null || !plain(row.title)) throw Error();
        return {id:String(row[field]), title:plain(row.title), source:Number(row.tablesource) || null,
          date:plain(row.updt_date)};
      });
      const pages = Number(d[0]?.pages);
      if (!Number.isInteger(pages) || pages < 0) throw Error();
      return json({items,pages:Math.max(1,pages)});
  } catch { return json({error:'Respons BPS belum dapat dibaca. Coba muat ulang.'}, 502); }
});
