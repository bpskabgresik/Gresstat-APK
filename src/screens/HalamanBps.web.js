import { Button, Linking } from 'react-native';
export default function HalamanBps({url}) {
  return <><iframe title="Tabel resmi BPS Kabupaten Gresik" src={url} style={{width:'100%',height:540,border:0}}/>
    <Button title="Buka halaman tabel BPS" onPress={()=>Linking.openURL(url)}/></>;
}
