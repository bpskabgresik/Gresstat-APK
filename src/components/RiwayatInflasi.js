import { useIsFocused } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import useBpsQuery from '../hooks/useBpsQuery';

const bulan = new Intl.DateTimeFormat('id-ID',{month:'short',year:'2-digit',timeZone:'UTC'});
const persen = new Intl.NumberFormat('id-ID',{minimumFractionDigits:2,maximumFractionDigits:2});
async function baca({signal}) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/,'');
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error('Konfigurasi Supabase belum lengkap.');
  const path = '/rest/v1/indikator_strategis_bps?kode=eq.inflasi&select=periode,nilai&order=periode.desc&limit=12';
  const res = await fetch(url+path,{headers:{apikey:key},signal});
  if (!res.ok) throw Error('Riwayat inflasi belum dapat dimuat.');
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.some(r=>!Number.isFinite(r.nilai) || !/^\d{4}-(0[1-9]|1[0-2])-01$/.test(r.periode))) throw Error('Data inflasi belum sesuai.');
  return rows.reverse();
}
function monthIndex(date) {
  return Number(date.slice(0,4))*12 + Number(date.slice(5,7));
}
export default function RiwayatInflasi({navigation}) {
  const focused = useIsFocused();
  const {items=[],status,message,retry} = useBpsQuery(baca,undefined,focused);
  const high = Math.max(0,...items.map(r=>r.nilai));
  const low = Math.min(0,...items.map(r=>r.nilai));
  const scale = 80/(high-low || 1);
  const latest = items[items.length-1];
  const previous = items[items.length-2];
  const diff = previous && monthIndex(latest.periode)-monthIndex(previous.periode)===1
    ? latest.nilai-previous.nilai : null;
  return <View style={s.block}>
    <Text style={s.title}>Riwayat inflasi umum</Text>
    <Text style={s.note}>Perubahan harga dibanding bulan yang sama tahun sebelumnya.</Text>
    {status==='loading' && <Text>Memuat riwayat…</Text>}
    {status==='error' && <Pressable accessibilityRole="button" onPress={retry}><Text style={s.link}>{message} Coba lagi</Text></Pressable>}
    {status==='ready' && !items.length && <Text>Riwayat belum tersedia.</Text>}
    {!!items.length && <ScrollView horizontal showsHorizontalScrollIndicator><View style={s.row}>
      {items.map(({periode,nilai})=>{
        const label=bulan.format(new Date(periode+'T00:00:00Z'));
        return <View key={periode} accessible accessibilityLabel={label+', '+persen.format(nilai)+' persen'} style={s.col}>
          <Text style={s.value}>{persen.format(nilai)}%</Text>
          <View style={s.plot}>
            <View style={[s.axis,{top:high*scale}]}/>
            <View style={[s.bar,{top:(high-Math.max(nilai,0))*scale,height:Math.abs(nilai)*scale,
              backgroundColor:nilai<0?'#A75812':'#18659B'}]}/>
          </View><Text style={s.note}>{label}</Text>
        </View>;
      })}
    </View></ScrollView>}
    {diff!==null && <Text style={s.note}>{diff===0?'Sama dengan bulan sebelumnya.':
      (diff>0?'Naik ':'Turun ')+persen.format(Math.abs(diff))+' poin persentase dari bulan sebelumnya.'}</Text>}
    <Pressable accessibilityRole="button" style={s.button} onPress={()=>navigation.navigate('Beranda',{
      screen:'TabelStatistik',params:{bukaInflasi:true},
    })}><Text style={s.link}>Buka tabel inflasi BPS</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({
  block:{gap:8,paddingVertical:8},title:{fontSize:16,fontWeight:'700',color:'#15354F'},note:{fontSize:13,color:'#475D70'},
  row:{flexDirection:'row',paddingVertical:8},col:{width:74,alignItems:'center',gap:5},value:{fontVariant:['tabular-nums'],color:'#173F60'},
  plot:{width:'100%',height:82},axis:{position:'absolute',height:1,width:'100%',backgroundColor:'#A1B3C3'},
  bar:{position:'absolute',left:23,width:28,borderRadius:3},link:{fontWeight:'600',color:'#145581'},button:{paddingVertical:12}
});
