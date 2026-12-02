import { useState } from 'react';
import { ScrollView, View, StyleSheet } from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import StatCard from '../components/StatCard';
import FilterChips from '../components/FilterChips';
import { indikator } from '../data/indikator';
import { colors } from '../theme/colors';

export default function PreviewKomponenScreen() {
const [selected, setSelected] = useState('Semua');
// Dua kartu per baris, sesuai Figma
const rows = [indikator.slice(0, 2), indikator.slice(2, 4)];

return (
<View style={styles.container}>
<ScreenHeader title="Indikator Strategis" subtitle="Pembaruan data makro berkala" onBack={() => {}} />
<ScrollView contentContainerStyle={styles.content}>
<FilterChips
options={['Semua', 'Kegiatan', 'Pengumuman', 'Siaran Langsung']}
selected={selected}
onSelect={setSelected}
/>
{rows.map((row, index) => (
<View key={index} style={styles.row}>
{row.map((item) => (
<StatCard key={item.id} label={item.label} value={item.value} badge={item.badge} tone={item.tone} icon={item.icon} />
))}
</View>
))}
</ScrollView>
</View>
);
}

const styles = StyleSheet.create({
container: { flex: 1, backgroundColor: colors.background },
content: { paddingHorizontal: 24, paddingTop: 8, paddingBottom: 24, gap: 16 },
row: { flexDirection: 'row', gap: 16 },
});