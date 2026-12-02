import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import AppIcon from './AppIcon';
import { agen, pesan } from '../assets/icons';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

export default function KartuPst({ onPress }) {
const navigation = useNavigation();

return (
<View style={styles.wrapper}>
<View style={styles.card}>
<View style={{ alignSelf: 'flex-start' }}>
<AppIcon icon={agen} />
</View>
<Text style={styles.title}>Layanan PST Virtual</Text>
<Text style={styles.sub}>Konsultasi Data & Riset Akademik</Text>
<Text style={styles.desc}>
Butuh data yang belum tersedia di aplikasi? Tanyakan langsung kepada petugas Pelayanan Statistik Terpadu BPS.
</Text>
<Pressable style={styles.button} onPress={() => navigation.navigate('KonsultasiPst')}>
<AppIcon icon={pesan} />
<Text style={styles.buttonText}>Tanya BPS</Text>
</Pressable>
</View>
</View>
);
}

const styles = StyleSheet.create({
wrapper: { paddingHorizontal: 24 },
card: {
backgroundColor: colors.white,
borderWidth: 1,
borderColor: colors.border,
borderRadius: 20,
padding: 16,
gap: 8,
},
title: { fontFamily: fonts.bold, fontSize: sizes.subheading, color: colors.black },
sub: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.primaryBlue },
desc: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textDark },
button: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'center',
gap: 8,
backgroundColor: colors.primaryBlue,
borderRadius: 20,
paddingVertical: 10,
marginTop: 8,
},
buttonText: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: colors.white },
});
