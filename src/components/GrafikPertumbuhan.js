import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const percent = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const height = 104;

export function formatPersen(value) {
  return percent.format(value);
}

export default function GrafikPertumbuhan({ rows }) {
  const points = [...rows].reverse();
  const latest = points[points.length - 1];
  const first = points[0];
  const minimum = Math.min(0, ...points.map((point) => point.value));
  const maximum = Math.max(0, ...points.map((point) => point.value));
  const scale = height / (maximum - minimum || 1);
  const zero = maximum * scale;
  const description = points.map((point) => point.reference_year + ': ' + formatPersen(point.value) + ' persen').join('. ');

  return (
    <View accessible accessibilityLabel={'Grafik pertumbuhan ekonomi. ' + description} style={styles.chart}>
      <Text style={styles.title}>Tren pertumbuhan {first.reference_year}–{latest.reference_year}</Text>
      <Text style={styles.label}>Perubahan PDRB harga konstan per tahun (%)</Text>
      <View style={styles.columns}>
        {points.map((point) => {
          const active = point === latest;
          const positive = point.value >= 0;
          const barHeight = Math.abs(point.value) * scale;

          return (
            <View key={point.reference_year} style={styles.column}>
              <Text style={styles.label}>{formatPersen(point.value)}%</Text>
              <View style={styles.plot}>
                <View style={[styles.axis, { top: zero }]} />
                <View style={[
                  styles.bar,
                  positive ? styles.positive : styles.negative,
                  active && styles.active,
                  { top: positive ? zero - barHeight : zero, height: barHeight },
                ]} />
              </View>
              <Text style={styles.label}>{point.reference_year}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { padding: 10, borderRadius: 12, gap: 6, backgroundColor: colors.background },
  title: { fontFamily: fonts.bold, fontSize: 14, color: colors.black },
  columns: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 },
  column: { flex: 1, minWidth: 0, alignItems: 'center', gap: 5 },
  plot: { height, width: '100%', alignItems: 'center', position: 'relative' },
  axis: { position: 'absolute', width: '100%', height: 1, backgroundColor: colors.textDark },
  bar: { position: 'absolute', width: '55%' },
  positive: { backgroundColor: '#7CA3EE' },
  negative: { backgroundColor: '#A34D22' },
  active: { backgroundColor: colors.primaryBlue },
  label: { fontFamily: fonts.regular, fontSize: 11, color: colors.textDark },
});
