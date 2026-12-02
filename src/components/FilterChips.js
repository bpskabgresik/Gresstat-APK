import { ScrollView, Pressable, Text, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

export default function FilterChips({ options, selected, onSelect }) {
return (
<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
{options.map((option) => {
const active = option === selected;
return (
<Pressable
key={option}
onPress={() => onSelect(option)}
style={[styles.chip, active ? styles.chipActive : styles.chipInactive]}
>
<Text style={[styles.text, active ? styles.textActive : styles.textInactive]}>{option}</Text>
</Pressable>
);
})}
</ScrollView>
);
}

const styles = StyleSheet.create({
row: { gap: 8, alignItems: 'center' },
chip: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
chipActive: { backgroundColor: colors.primaryBlue },
chipInactive: { backgroundColor: colors.chipInactive },
text: { fontSize: sizes.bodySmall },
textActive: { fontFamily: fonts.bold, color: colors.background },
textInactive: { fontFamily: fonts.regular, color: colors.textDark },
});