import { useFonts, FiraSans_400Regular, FiraSans_700Bold } from '@expo-google-fonts/fira-sans';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import NavApp from './src/navigation/NavApp';

export default function App() {
const [fontsLoaded] = useFonts({ FiraSans_400Regular, FiraSans_700Bold });

// Tunggu font siap supaya teks tidak berganti bentuk saat tampil
if (!fontsLoaded) return null;

return (
<SafeAreaProvider>
<StatusBar style="dark" />
<NavApp />
</SafeAreaProvider>
);
}