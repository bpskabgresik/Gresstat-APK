import { sheetMatrix } from './sumber.mjs';
export async function readWorkbook(input: ArrayBuffer | string, selection: string | null) {
  const XLSX = await import('npm:xlsx@0.18.5');
  const book = XLSX.read(input,{type:typeof input==='string'?'string':'array',cellHTML:false,cellFormula:false});
  const sheets = book.SheetNames.map((label,i)=>({id:String(i),label})).filter(({label})=>book.Sheets[label]?.['!ref']);
  const chosen = selection == null ? sheets[0] : sheets.find(s=>s.id===selection);
  if (!chosen) return null;
  const sheet = book.Sheets[chosen.label];
  const range=XLSX.utils.decode_range(sheet['!ref']!);
  if ((range.e.r-range.s.r+1)*(range.e.c-range.s.c+1)>150000) throw Error('Lembar terlalu besar.');
  const grid=XLSX.utils.sheet_to_json(sheet,{header:1,raw:false,defval:null,blankrows:false}) as unknown[][];
  const matrix=sheetMatrix(grid,chosen.label);
  return matrix ? {matrix,years:sheets.length>1?sheets:[],selected:chosen.id} : null;
}
export async function fetchSheet(url:string) {
  const response=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(18000)});
  if(!response.ok || Number(response.headers.get('content-length'))>8000000) throw Error();
  const reader=response.body?.getReader();
  if(!reader) throw Error();
  const chunks:Uint8Array[]=[];let total=0;
  while(true){
    const {done,value}=await reader.read();if(done)break;
    total+=value.length;if(total>8000000){await reader.cancel();throw Error();}
    chunks.push(value);
  }
  const bytes=new Uint8Array(total);let offset=0;
  for(const part of chunks){bytes.set(part,offset);offset+=part.length;}
  const html=new TextDecoder().decode(bytes.subarray(0,4096));
  if (!(bytes[0]===0x50 && bytes[1]===0x4b || bytes[0]===0xd0 && bytes[1]===0xcf || /<table\b/i.test(html))) throw Error();
  return bytes.buffer;
}
