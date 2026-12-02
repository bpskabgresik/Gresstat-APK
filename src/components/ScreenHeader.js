import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

export default function ScreenHeader({ title, subtitle, onBack }) {
const insets = useSafeAreaInsets();

return (
<View style={[styles.container, { paddingTop: insets.top + 16 }]}>
{onBack ? (
<Pressable onPress={onBack} style={styles.back} accessibilityLabel="Kembali">
<Text style={styles.backText}>←</Text>
</Pressable>
) : null}
<View style={styles.texts}>
<Text style={styles.title}>{title}</Text>
{subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
</View>
</View>
);
}

const styles = StyleSheet.create({
container: {
flexDirection: 'row',
alignItems: 'flex-start',
paddingHorizontal: 24,
paddingBottom: 10,
backgroundColor: colors.background,
},
// Area sentuh 44 agar mudah ditekan, sesuai pedoman layar sentuh
back: { width: 44, height: 44, justifyContent: 'center', marginRight: 6 },
backText: { fontSize: 22, color: colors.black },
texts: { flex: 1, gap: 7 },
title: { fontFamily: fonts.bold, fontSize: sizes.subheading, color: colors.black },
subtitle: { fontFamily: fonts.regular, fontSize: sizes.bodyLarge, color: colors.textDark },
});