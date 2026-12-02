import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';
import AppIcon from './AppIcon';
import { kbli } from '../assets/icons';

export default function BannerKbli({ onPress }) {
const navigation = useNavigation();

return (
<View style={styles.wrapper}>
<View style={styles.card}>
<View style={styles.textArea}>
<Text style={styles.title}>Jangan salah KBLI!</Text>
<Text style={styles.sub}>Konsultasi bersama Putri Cempo</Text>
<Pressable style={[styles.button, { flexDirection: 'row', alignItems: 'center', gap: 6 }]} onPress={() => navigation.navigate('KonsultasiPst', { draft: 'Saya ingin berkonsultasi tentang kode KBLI untuk usaha saya.' })}>
<AppIcon icon={kbli} />
<Text style={styles.buttonText}>Konsultasi KBLI</Text>
</Pressable>
</View>
<Image source={require('../../assets/putri-cempo.png')} style={styles.photo} resizeMode="cover" />
</View>
</View>
);
}

const styles = StyleSheet.create({
wrapper: { paddingHorizontal: 24 },
card: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-between',
backgroundColor: colors.primaryDark,
borderRadius: 20,
padding: 16,
gap: 12,
},
textArea: { flex: 1, gap: 6 },
title: { fontFamily: fonts.bold, fontSize: sizes.subheading, color: colors.white },
sub: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.white },
button: {
alignSelf: 'flex-start',
backgroundColor: colors.accent,
borderRadius: 20,
paddingHorizontal: 14,
paddingVertical: 8,
marginTop: 6,
},
buttonText: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.white },
photo: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.borderStrong },
});
