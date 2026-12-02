import {readFileSync,writeFileSync} from 'node:fs';
const card='src/screens/DataStrategisScreen.js';
const catalog='src/screens/TabelStatistikScreen.js';
function insert(text,anchor,addition) {
  if(text.includes(addition.trim())) return text;
  if(text.split(anchor).length!==2) throw Error('Pola belum cocok: '+anchor+'. Periksa versi layar sebelum memasang.');
  return text.replace(anchor, addition+anchor);
}
const currentCard=readFileSync(card,'utf8');
const currentCatalog=readFileSync(catalog,'utf8');
let nextCard=insert(currentCard,"import GrafikPertumbuhan","import RiwayatInflasi from '../components/RiwayatInflasi';\n");
nextCard=insert(nextCard,"      {item.id === 'ekonomi' && (","      {item.id === 'inflasi' && <RiwayatInflasi navigation={navigation} />}\n");
let nextCatalog=insert(currentCatalog,"import { useFocusEffect", "import { useEffect } from 'react';\n");
nextCatalog=insert(nextCatalog,'  const node = stack[stack.length - 1];',`  useEffect(() => {
    if (!route?.params?.bukaInflasi) return;
    setPdrb(false);
    setGroup(null);
    setStack([root, {mode:'detail',id:'NDE0IzI=',source:2,subject:'536',page:1,
      title:'Tingkat Inflasi Year on Year (y-on-y) menurut Kelompok Pengeluaran'}]);
    navigation.setParams({bukaInflasi:undefined});
  }, [navigation,route?.params?.bukaInflasi]);
`);
if(currentCard!==nextCard) writeFileSync(card,nextCard);
if(currentCatalog!==nextCatalog) writeFileSync(catalog,nextCatalog);
console.log('Kartu dan navigasi Inflasi siap.');
