import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

export default function PlaceholderScreen({ route }) {
return (
<View style={styles.container}>
<Text style={styles.title}>{route.name}</Text>
<Text style={styles.note}>Layar ini akan dibuat di tahap berikutnya</Text>
</View>
);
}

const styles = StyleSheet.create({
container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
title: { fontFamily: fonts.bold, fontSize: sizes.subheading, color: colors.primary },
note: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textSecondary, marginTop: 8 },
});