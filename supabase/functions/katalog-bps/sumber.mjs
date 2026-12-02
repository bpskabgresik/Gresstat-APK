const plain = x => String(x ?? '').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/\s+/g,' ').trim();
export function simMatrix(inner, year) {
  const entries = Object.entries(inner?.kolom || {});
  if (!entries.length || !Array.isArray(inner.data) || !inner.data.length) return null;
  const columns = entries.map(([id,col])=>({key:id,metric:plain(col.nama_variabel || id),
    period:String(year),unit:plain(col.satuan),decimal:null}));
  const rows = inner.data.map(row=>({title:plain(row.label_raw || row.label),
    cells:columns.map(c=>row.variables?.[c.key]?.value ?? null)}));
  if (!rows.some(r=>r.cells.some(v=>v!=null && v!==''))) return null;
  return {axis:plain(inner.label_kategori) || 'Kategori',columns,rows,note:plain(inner.catatan)};
}
export async function simdasi(read,key,title,subject,year) {
  const url = (endpoint,params) => {
    const target=new URL('https://webapi.bps.go.id/v1/api/interoperabilitas/datasource/simdasi/id/'+endpoint+'/');
    target.search=new URLSearchParams({wilayah:'3525000',key,...params}); return target;
  };
  const catalog=(await read(url(23,{}))).data?.[1]?.data;
  const norm=s=>plain(s).normalize('NFKC').toLowerCase();
  if (!title || !Array.isArray(catalog)) return null;
  const matches=catalog.filter(t=>norm(t.judul)===norm(title) && (t.id_subjek==null || !subject || String(t.id_subjek)===subject));
  if (matches.length!==1) return null;
  const t=matches[0];
  const years=[...new Set((t.ketersediaan_tahun || []).map(String).filter(y=>/^\d{4}$/.test(y)))].sort().reverse().map(id=>({id,label:id}));
  const selected=year || years[0]?.id;
  if (!selected || !years.some(y=>y.id===selected)) return null;
  const inner=(await read(url(25,{tahun:selected,id_tabel:String(t.id_tabel)}))).data?.[1];
  if (inner?.tahun_data && String(inner.tahun_data)!==selected) return null;
  const matrix=simMatrix(inner,selected);
  return matrix ? {matrix,years,selected} : null;
}

// Keep source rows, merged headings, notes and blank cells in their original positions.
export function sheetMatrix(grid, name) {
  const width=grid.reduce((n,row)=>Math.max(n,row.length),0);
  if(width<2 || !grid.length) return null;
  const label=i=>{let s=''; for(let n=i+1;n;n=Math.floor((n-1)/26)) s=String.fromCharCode(65+(n-1)%26)+s;return s;};
  const columns=Array.from({length:width-1},(_,j)=>({key:String(j+1),metric:label(j+1),period:'',unit:'',decimal:null}));
  const rows=grid.filter(row=>row.some(v=>v!=null && v!=='')).map(row=>({
    title:String(row[0] ?? ''),cells:columns.map((_,j)=>row[j+1] ?? null)}));
  if (!rows.length) return null;
  return {axis:'A',columns,rows,note:name || ''};
}
