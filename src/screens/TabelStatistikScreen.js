import { useCallback, useState } from 'react';
import { AppState, BackHandler, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import MatriksBps from './MatriksBps';
import IkonTabel from '../components/IkonTabel';
import ScreenHeader from '../components/ScreenHeader';
import TabelPdrbDetail from './TabelPdrbDetail';

const root = { mode: 'kelompok', title: 'Data Tabel Statistik', page: 1 };
function categoryTheme(title) {
  if (/ekonomi/i.test(title)) return { icon:'chart', tint:'#FFF0DD', ink:'#99520D' };
  if (/lingkungan/i.test(title)) return { icon:'leaf', tint:'#E4F4EB', ink:'#236747' };
  return { icon:'people', tint:'#E2F1FC', ink:'#116493' };
}
const refreshMs = 5 * 60 * 1000;
async function load(mode, id, page, signal, year, item) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/+$/, '');
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw Error('Konfigurasi Supabase belum lengkap.');
  const query = new URLSearchParams({ mode, id: id || '', page: String(page) });
  if (mode === 'detail' && item) {
    query.set('title', item.title);
    query.set('source', String(item.source || ''));
    query.set('subject', String(item.subject || ''));
  }
  if (year) query.set('year',year);
  const response = await fetch(url + '/functions/v1/katalog-bps?' + query, {headers:{apikey:key},signal});
  const result = await response.json();
  if (!response.ok) throw Error(result.error || 'Katalog gagal dimuat.');
  return result;
}
function Button({ label, onPress }) {
  return <Pressable accessibilityRole="button" style={s.button} onPress={onPress}><Text style={s.link}>{label}</Text></Pressable>;
}
export default function TabelStatistikScreen({ navigation, route }) {
  const [stack, setStack] = useState([root]);
  const [pdrb, setPdrb] = useState(route?.params?.detail === 'pdrb');
  const [group, setGroup] = useState(null);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState({key:'', data:null, loading:true, error:''});
  useEffect(() => {
    if (!route?.params?.bukaInflasi) return;
    setPdrb(false);
    setGroup(null);
    setStack([root, {mode:'detail',id:'NDE0IzI=',source:2,subject:'536',page:1,
      title:'Tingkat Inflasi Year on Year (y-on-y) menurut Kelompok Pengeluaran'}]);
    navigation.setParams({bukaInflasi:undefined});
  }, [navigation,route?.params?.bukaInflasi]);
  const node = stack[stack.length - 1];
  const queryKey = JSON.stringify([node.mode,node.id,node.page,group,node.year]);
  const goBack = useCallback(() => {
    if (pdrb) { setPdrb(false); return true; }
    if (stack.length > 1) { setStack(old => old.slice(0,-1)); return true; }
    if (group) { setGroup(null); return true; }
    return false;
  }, [pdrb,stack.length,group]);
  useFocusEffect(useCallback(() => {
    const listener = BackHandler.addEventListener('hardwareBackPress', goBack);
    return () => listener.remove();
  }, [goBack]));
  useFocusEffect(useCallback(() => {
    if (pdrb) return undefined;
    const controller = new AbortController();
    let running = false;
    async function refresh() {
      if (running || AppState.currentState === 'background') return;
      running = true;
      setState(old => ({key:queryKey, data:old.key === queryKey ? old.data : null, loading:true,error:''}));
      try {
        const data = await load(node.mode,node.id,node.page,controller.signal,node.year,node);
        if (node.mode === 'kelompok' && group) {
          const subjects = [];
          let page = 1;
          let batch;
          do {
            batch = await load('subjek',group,page++,controller.signal);
            subjects.push(...batch.items);
          } while (page <= batch.pages);
          data.subjects = subjects;
        }
        if (!controller.signal.aborted) setState({key:queryKey,data,loading:false,error:''});
      } catch (err) {
        if (!controller.signal.aborted) setState(old => ({...old,loading:false,error:err.message}));
      } finally { running = false; }
    }
    refresh();
    const timer = setInterval(refresh,refreshMs);
    const listener = AppState.addEventListener('change', value => { if (value === 'active') refresh(); });
    return () => { controller.abort(); clearInterval(timer); listener.remove(); };
  }, [node,group,queryKey,reload,pdrb]));
  const data = state.key === queryKey ? state.data : null;
  const error = state.key === queryKey && state.error;
  const next = target => { setStack(old => [...old,{...target,page:1}]); };
  const pageTo = page => setStack(old => [...old.slice(0,-1),{...node,page}]);
  const retry = () => setReload(old => old + 1);
  if (pdrb) return <TabelPdrbDetail onBack={() => setPdrb(false)} />;
  return <View style={s.screen}>
    <ScreenHeader title={node.title} subtitle="BPS Kabupaten Gresik" onBack={() => { if (!goBack()) navigation.goBack(); }} />
    <ScrollView key={node.mode + (node.id || '') + node.page} contentContainerStyle={s.content}
      refreshControl={<RefreshControl refreshing={state.loading} onRefresh={retry} />}>
      {error && node.mode !== 'detail' ? <Button label={error + ' Ketuk untuk mencoba lagi.'} onPress={retry} /> : null}
      {node.mode === 'kelompok' && <>
        {(data?.items || []).map(item => {
          const theme = categoryTheme(item.title);
          const expanded = group === item.id;
          return <View key={item.id} style={[s.card,expanded && s.expanded]}>
            <Pressable accessibilityRole="button" accessibilityState={{expanded}}
              onPress={() => setGroup(expanded ? null : item.id)}
              style={({pressed}) => [s.row,pressed && s.pressed]}>
              <View style={[s.iconTile,{backgroundColor:theme.tint}]}>
                <IkonTabel name={theme.icon} color={theme.ink} size={25}/>
              </View>
              <Text style={s.title}>{item.title}</Text>
              <IkonTabel name={expanded ? 'up' : 'down'} size={18}/>
            </Pressable>
            {expanded && <View style={s.subjects}>
              {data.subjects?.length ? data.subjects.map(sub =>
                <Button key={sub.id} label={sub.title} onPress={() => next({mode:'tabel',id:sub.id,title:sub.title})}/>
              ) : <Text style={s.note}>Belum ada subjek.</Text>}
            </View>}
          </View>;
        })}
      </>}
      {node.mode === 'tabel' && data?.items?.map(item => <View style={s.card} key={item.id}>
        <Button label={item.title} onPress={() => next({mode:'detail',id:item.id,title:item.title,subject:node.id,source:item.source,date:item.date})}/>
        {!!item.date && <Text style={s.note}>Diperbarui BPS · {item.date}</Text>}
      </View>)}
      {data?.items?.length === 0 && <Text style={s.note}>Belum ada tabel atau kategori untuk pilihan ini.</Text>}
      {data?.pages > 1 && <View style={s.pager}>
        {node.page > 1 && <Button label="Sebelumnya" onPress={() => pageTo(node.page-1)}/>}
        <Text>{node.page} / {data.pages}</Text>
        {node.page < data.pages && <Button label="Berikutnya" onPress={() => pageTo(node.page+1)}/>}
      </View>}
      {node.mode === 'detail' && <MatriksBps key={node.id} node={node} data={data} error={error}
        retry={retry} onYear={year=>setStack(old=>[...old.slice(0,-1),{...node,year}])}/>}
    </ScrollView>
  </View>;
}
const s = StyleSheet.create({
  screen: {flex:1,backgroundColor:'#F4F7FA'},
  content: {paddingHorizontal:16,paddingTop:14,paddingBottom:36,gap:12},
  card: {backgroundColor:'white',borderRadius:17,borderWidth:1,borderColor:'#D7E1E9',overflow:'hidden'},
  expanded: {borderColor:'#A4C3D8'}, subjects: {borderTopWidth:1,borderColor:'#E1EAF1',paddingHorizontal:6},
  row: {minHeight:76,flexDirection:'row',alignItems:'center',paddingHorizontal:15,paddingVertical:12,gap:12},
  iconTile: {width:42,height:42,borderRadius:13,alignItems:'center',justifyContent:'center'},
  title: {flex:1,fontSize:17,lineHeight:23,fontWeight:'700',color:'#142F46'},
  button: {minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10,paddingHorizontal:14,paddingVertical:12},
  pressed: {backgroundColor:'#EAF3FA'}, link: {flexShrink:1,fontSize:15,lineHeight:21,color:'#214E70',fontWeight:'500'},
  note: {color:'#516978',fontSize:13,paddingHorizontal:14,paddingBottom:12},
  pager: {flexDirection:'row',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap'}
});
