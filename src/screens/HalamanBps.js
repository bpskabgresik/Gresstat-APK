import { useState } from 'react';
import { Button, Linking, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

export default function HalamanBps({url}) {
  const [attempt,setAttempt]=useState(0);
  const [failed,setFailed]=useState(false);
  return <View style={{height:540}}>
    {failed ? <View><Text>Halaman tabel BPS belum dapat dimuat.</Text>
      <Button title="Coba lagi" onPress={()=>{setFailed(false);setAttempt(n=>n+1);}}/></View> :
      <WebView key={attempt} source={{uri:url}} style={{flex:1}} startInLoadingState nestedScrollEnabled
        onError={()=>setFailed(true)} onHttpError={e=>{if(e.nativeEvent.url===url && e.nativeEvent.statusCode>=400)setFailed(true);}}/>}
    <Button title="Buka tabel di browser" onPress={()=>Linking.openURL(url).catch(()=>setFailed(true))}/>
  </View>;
}
