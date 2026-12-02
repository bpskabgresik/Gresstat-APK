import { useState } from 'react';
import { Alert, Linking, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import IkonTabel from '../components/IkonTabel';

function Action({children, onPress, active, primary, icon, disabled}) {
  const filled = primary || active;
  return <Pressable accessibilityRole="button" disabled={disabled}
    accessibilityState={{disabled,selected:active}} onPress={onPress}
    style={({pressed}) => [s.action,filled && s.active,(disabled || pressed) && s.dim]}>
    {icon && <IkonTabel name={icon} size={17} color={filled ? 'white' : '#31536B'}/>}
    <Text style={[s.actionText,filled && s.white]}>{children}</Text>
  </Pressable>;
}
function valueText(v, col) {
  if (v == null || v === '') return '—';
  if (typeof v !== 'number') return String(v);
  return v.toLocaleString('id-ID',col.decimal == null ? {} : {minimumFractionDigits:col.decimal,maximumFractionDigits:col.decimal});
}
async function exportCsv(matrix, rows, title) {
  const lines = [[matrix.axis,...matrix.columns.map(c=>[c.metric,c.period,c.unit].filter(Boolean).join(' · '))],
    ...rows.map(r=>[r.title,...r.cells.map(v=>v==null?'':String(v))])];
  const text = '\uFEFF'+lines.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(';')).join('\r\n');
  const name = (title.replace(/[^\p{L}\p{N} -]/gu,'').trim().slice(0,90) || 'Tabel BPS') + '.csv';
  if (Platform.OS === 'android') {
    const saf = FS.StorageAccessFramework;
    const permission = await saf.requestDirectoryPermissionsAsync();
    if (!permission.granted) return;
    const uri = await saf.createFileAsync(permission.directoryUri,name.slice(0,-4),'text/csv');
    try { await FS.writeAsStringAsync(uri,text); } catch(e) { await FS.deleteAsync(uri,{idempotent:true}).catch(()=>{}); throw e; }
    Alert.alert('CSV tersimpan',name);
  } else if (Platform.OS === 'web') {
    const href=URL.createObjectURL(new Blob([text],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a'); a.href=href; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(href),1000);
  } else {
    const uri=FS.cacheDirectory+name;
    await FS.writeAsStringAsync(uri,text);
    try { await Sharing.shareAsync(uri,{mimeType:'text/csv'}); }
    finally { await FS.deleteAsync(uri,{idempotent:true}).catch(()=>{}); }
  }
}
export default function MatriksBps({node,data,error,onYear,retry}) {
  const [search,setSearch]=useState('');
  const [freeze,setFreeze]=useState(true);
  const [limit,setLimit]=useState(60);
  const [saving,setSaving]=useState(false);
  const slug=node.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  let token=node.id;
  try { token=decodeURIComponent(token); } catch {}
  const url='https://gresikkab.bps.go.id/id/statistics-table/'+node.source+'/'+encodeURIComponent(token)+'/'+(slug||'tabel')+'.html';
  const matrix=data?.matrix;
  if (!matrix) {
    if (!data && !error) return <Text style={s.hint}>Memuat tabel BPS…</Text>;
    return <View style={s.panel}><Text style={s.hint}>
      {error || data?.reason || 'Data tabel belum tersedia dari BPS.'}
    </Text><Action onPress={retry}>Coba muat ulang</Action>
      {!!data?.excel && <Action onPress={()=>Linking.openURL(data.excel).catch(()=>Alert.alert('Unduhan belum tersedia'))}>Unduh berkas BPS</Action>}
    </View>;
  }
  const rows=matrix.rows.filter(r=>[r.title,...r.cells].some(v=>String(v ?? '').toLowerCase().includes(search.trim().toLowerCase())));
  const failed=()=>Alert.alert('Tindakan belum berhasil','Silakan coba lagi.');
  async function download(){
    setSaving(true);
    try { await exportCsv(matrix,rows,node.title); } catch {failed();} finally {setSaving(false);}
  }
  return <View style={s.panel}>
    {!!(data.date || node.date) && <Text style={s.meta}>Diperbarui BPS · {data.date || node.date}</Text>}
    <View style={s.tools}>
      <Action primary icon="download" disabled={saving} onPress={download}>{saving?'Menyimpan…':'Unduh CSV'}</Action>
      <Action icon="copy" onPress={()=>Clipboard.setStringAsync(JSON.stringify({...matrix,rows})).then(ok=>Alert.alert(ok?'JSON tersalin':'JSON belum tersalin')).catch(failed)}>Salin JSON</Action>
      <Action icon="share" onPress={()=>Share.share({message:node.title+'\n'+url}).catch(failed)}>Bagikan</Action>
    </View>
    {!!data.years?.length && <ScrollView horizontal><View style={s.tools}>{data.years.map(y=>
      <Action key={y.id} active={y.id===data.selected} onPress={()=>onYear(y.id)}>{y.label}</Action>)}</View></ScrollView>}
    <View style={s.searchBox}><IkonTabel name="search" size={18}/><TextInput placeholderTextColor="#586F80" style={s.search} value={search} onChangeText={v=>{setSearch(v);setLimit(60);}} placeholder={'Cari '+matrix.axis} accessibilityLabel="Cari baris tabel"/></View>
    <View style={s.switchRow}><Text style={s.switchLabel}>Bekukan judul kolom</Text><Switch accessibilityLabel="Bekukan judul kolom" trackColor={{true:'#3677A5'}} value={freeze} onValueChange={setFreeze}/></View>
    <View style={s.tableFrame}>
      <ScrollView horizontal nestedScrollEnabled showsHorizontalScrollIndicator>
        <ScrollView nestedScrollEnabled style={{maxHeight:460}} stickyHeaderIndices={freeze?[0]:[]}>
          <View style={s.head}>
            <View style={[s.cell,s.axisHead]}><Text style={s.heading}>{matrix.axis}</Text></View>
            {matrix.columns.map((c,i)=><View key={i} style={[s.cell,s.columnHead]}>
              <Text style={s.heading}>{c.metric}</Text>
              <Text style={s.period}>{[c.period,c.unit].filter(Boolean).join(' · ')}</Text>
            </View>)}
          </View>
          {rows.slice(0,limit).map((r,i)=><View key={i} style={[s.line,i%2===1 && s.stripe]}>
            <View style={[s.cell,s.axisCell]}><Text style={s.rowLabel}>{r.title}</Text></View>
            {r.cells.map((v,j)=><View key={j} style={s.cell}><Text style={s.number}>
              {valueText(v,matrix.columns[j])}
            </Text></View>)}
          </View>)}
        </ScrollView>
      </ScrollView>
    </View>
    {!rows.length && <Text>Tidak ada baris yang cocok.</Text>}
    {rows.length>limit && <Action onPress={()=>setLimit(limit+60)}>Tampilkan baris berikutnya</Action>}
    {!!matrix.note && <Text style={s.meta}>{matrix.note}</Text>}
    <Action onPress={()=>Linking.openURL(url).catch(failed)}>Halaman sumber BPS</Action>
  </View>;
}
const s = StyleSheet.create({
  panel: {gap:12}, meta: {color:'#4B6174',fontSize:13,lineHeight:19}, tools: {flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:7},
  action: {minHeight:44,paddingHorizontal:12,paddingVertical:8,backgroundColor:'white',borderWidth:1,borderColor:'#C8D8E4',
    borderRadius:11,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
  active: {backgroundColor:'#155580',borderColor:'#155580'},actionText: {fontSize:14,fontWeight:'600',color:'#204865'},white: {color:'white'},dim: {opacity:0.65},
  searchBox: {minHeight:48,borderWidth:1,borderColor:'#CCD9E3',backgroundColor:'white',borderRadius:12,flexDirection:'row',alignItems:'center',gap:9,paddingHorizontal:13},
  search: {flex:1,minHeight:46,color:'#172E44',fontSize:15},switchRow: {flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
  switchLabel: {color:'#314B5E',fontSize:14,flexShrink:1},tableFrame: {borderWidth:1,borderColor:'#C6D6E2',borderRadius:14,overflow:'hidden',backgroundColor:'white'},
  head: {flexDirection:'row',backgroundColor:'#173C5C'},heading: {color:'white',fontWeight:'700',fontSize:14,lineHeight:19},
  period: {color:'#D4E8F6',fontSize:12,lineHeight:17,marginTop:5},columnHead: {borderColor:'#3E627D'},axisHead: {width:142,backgroundColor:'#15354F',borderColor:'#3E627D'},
  line: {flexDirection:'row',backgroundColor:'white'},stripe: {backgroundColor:'#F4F8FB'},
  cell: {width:154,minHeight:46,justifyContent:'center',borderRightWidth:StyleSheet.hairlineWidth,borderBottomWidth:StyleSheet.hairlineWidth,
    borderColor:'#CCDAE4',paddingHorizontal:12,paddingVertical:12},
  axisCell: {width:142,backgroundColor:'#ECF3F8'},rowLabel: {color:'#1D4059',fontWeight:'600',fontSize:14,lineHeight:20},
  number: {color:'#172F43',fontVariant:['tabular-nums'],textAlign:'right',fontSize:15},hint: {padding:12,color:'#4B6174'}
});
