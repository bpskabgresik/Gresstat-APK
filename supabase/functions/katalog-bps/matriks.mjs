export function variableId(token) {
  try {
    return /^(\d+)#2$/.exec(atob(decodeURIComponent(token)))?.[1];
  } catch { return undefined; }
}

export function matriks(data) {
  const {var: variables, vervar, turvar, tahun, turtahun, datacontent} = data;
  if (![variables,vervar,turvar,tahun,turtahun].every(axis => Array.isArray(axis) && axis.length) ||
      !datacontent || typeof datacontent !== 'object') return null;
  const clean = x => String(x ?? '').replace(/<br\s*\/?\s*>/gi,' ').replace(/<[^>]+>/g,'').trim();
  if (variables.length * vervar.length * turvar.length * tahun.length * turtahun.length > 150000) return null;
  const columns = [];
  for (const v of variables) for (const m of turvar) for (const y of tahun) for (const p of turtahun) {
    const metric = [variables.length > 1 || (turvar.length === 1 && String(m.val) === '0') ? clean(v.label) : '',
      String(m.val) !== '0' || turvar.length > 1 ? clean(m.label) : ''].filter(Boolean).join(' · ');
    columns.push({key:[v.val,m.val,y.val,p.val].join(''),metric,year:clean(y.label),
      period:[clean(y.label),String(p.val) !== '0' || turtahun.length > 1 ? clean(p.label) : ''].filter(Boolean).join(' · '),
      unit:clean(v.unit),decimal:Number.isInteger(Number(v.decimal)) && v.decimal != null ? Math.max(0,Math.min(12,Number(v.decimal))) : null});
  }
  let available = false;
  const rows = vervar.map(v => ({
    title:clean(v.label),cells:columns.map(col => {
      const value = datacontent[String(v.val)+col.key] ?? null;
      if(value !== null && value !== '') available = true;
      return value;
    }),
  }));
  if (!available) return null;
  return {axis:clean(data.labelvervar) || 'Kategori',columns,rows,note:variables.map(v=>clean(v.note)).filter(Boolean).join(' · ')};
}
