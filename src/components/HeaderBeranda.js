import { View, Text, Image, TextInput, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppIcon from './AppIcon';
import { notifikasi, cari, suara, filter } from '../assets/icons';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

export default function HeaderBeranda() {
const insets = useSafeAreaInsets();

return (
<View style={[styles.container, { paddingTop: insets.top + 8 }]}>
{/* Gambar latar dibuat samar di atas warna biru tua */}
<Image source={require('../../assets/header-bg.png')} style={styles.bg} resizeMode="cover" />

  <View style={styles.topRow}>
    <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
    <AppIcon icon={notifikasi} />
  </View>

  <Text style={styles.tagline}>
    Akses indikator makro dan statistik terpadu Gresik dengan mudah.
  </Text>

  <View style={styles.search}>
    <AppIcon icon={cari} />
    <TextInput
      style={styles.input}
      placeholder="Cari Indikator (PDRB, IPM...)"
      placeholderTextColor={colors.textDark}
    />
    <AppIcon icon={suara} />
    <AppIcon icon={filter} />
  </View>
</View>

);
}

const styles = StyleSheet.create({
container: {
backgroundColor: colors.primaryDark,
borderBottomLeftRadius: 40,
borderBottomRightRadius: 40,
paddingHorizontal: 24,
paddingBottom: 28,
overflow: 'hidden',
},
bg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.25 },
topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
logo: { width: 88, height: 39 },
tagline: {
fontFamily: fonts.regular,
fontSize: sizes.bodyLarge,
color: colors.background,
marginTop: 16,
},
search: {
flexDirection: 'row',
alignItems: 'center',
gap: 12,
backgroundColor: colors.background,
borderRadius: 40,
paddingHorizontal: 15,
height: 54,
marginTop: 24,
},
input: { flex: 1, fontFamily: fonts.regular, fontSize: sizes.bodyLarge, color: colors.black },
});