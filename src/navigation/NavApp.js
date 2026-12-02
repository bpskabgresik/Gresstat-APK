import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import BerandaScreen from '../screens/BerandaScreen';
import DataStrategisScreen from '../screens/DataStrategisScreen';
import PublikasiScreen from '../screens/PublikasiScreen';
import BeritaScreen from '../screens/BeritaScreen';
import ProfilScreen from '../screens/ProfilScreen';
import DetailBeritaScreen from '../screens/DetailBeritaScreen';
import DetailPublikasiScreen from '../screens/DetailPublikasiScreen';
import DetailInfografisScreen from '../screens/DetailInfografisScreen';
import DetailBrsScreen from '../screens/DetailBrsScreen';
import DetailDataStrategisScreen from '../screens/DetailDataStrategisScreen';

import DetailLayananScreen from '../screens/DetailLayananScreen';
import TabelStatistikScreen from '../screens/TabelStatistikScreen';
import PlaceholderScreen from '../screens/PlaceholderScreen';
import TabBarPill from '../components/TabBarPill';
import KonsultasiPstScreen from '../screens/KonsultasiPstScreen';

const Tab = createBottomTabNavigator();
const BerandaNavigator = createNativeStackNavigator();
const RootNavigator = createNativeStackNavigator();
const tabs = ['Beranda', 'Data Strategis', 'Publikasi', 'Berita', 'Profil'];

function BerandaStack() {
  return (
    <BerandaNavigator.Navigator screenOptions={{ headerShown: false }}>
      <BerandaNavigator.Screen name="BerandaUtama" component={BerandaScreen} />
      <BerandaNavigator.Screen name="DetailLayanan" component={DetailLayananScreen} />
      <BerandaNavigator.Screen name="TabelStatistik" component={TabelStatistikScreen} />
    </BerandaNavigator.Navigator>
  );
}

const tabScreens = {
  Beranda: BerandaStack,
  'Data Strategis': DataStrategisScreen,
  Publikasi: PublikasiScreen,
  Berita: BeritaScreen,
  Profil: ProfilScreen,
};

function TabUtama() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBarPill {...props} />}
    >
      {tabs.map((name) => (
        <Tab.Screen
          key={name}
          name={name}
          component={tabScreens[name] ?? PlaceholderScreen}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function NavApp() {
  return (
    <NavigationContainer>
      <RootNavigator.Navigator screenOptions={{ headerShown: false }}>
        <RootNavigator.Screen name="TabUtama" component={TabUtama} />
        <RootNavigator.Screen name="DetailPublikasi" component={DetailPublikasiScreen} />
        <RootNavigator.Screen name="DetailInfografis" component={DetailInfografisScreen} />
        <RootNavigator.Screen name="DetailBrs" component={DetailBrsScreen} />
        <RootNavigator.Screen name="DetailBerita" component={DetailBeritaScreen} />
        <RootNavigator.Screen name="DetailDataStrategis" component={DetailDataStrategisScreen} />
        <RootNavigator.Screen name="KonsultasiPst" component={KonsultasiPstScreen} />
      </RootNavigator.Navigator>
    </NavigationContainer>
  );
}
