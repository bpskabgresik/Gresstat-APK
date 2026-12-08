import { Pressable, ScrollView, View, Text, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import HeaderBeranda from '../components/HeaderBeranda';
import BannerBerita from '../components/BannerBerita';
import LayananRow from '../components/LayananRow';
import StatCard from '../components/StatCard';
import { banner } from '../data/banner';
import { formatIndikator, indikatorStrategis } from '../data/indikatorStrategis';
import useBpsQuery from '../hooks/useBpsQuery';
import { getIndikatorStrategis } from '../services/indikatorStrategisBps';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';
import BannerKbli from '../components/BannerKbli';
import CekUsaha from '../components/CekUsaha';
import KartuPst from '../components/KartuPst';
import { kbli } from '../data/kbli';

export default function BerandaScreen({ navigation }) {
  const isFocused = useIsFocused();
  const { items = [], status, retry } = useBpsQuery(getIndikatorStrategis, undefined, isFocused);
  const rows = [indikatorStrategis.slice(0, 2), indikatorStrategis.slice(2)];
  const values = new Map(items.map((item) => [item.kode, item]));

  return (
    <View style={styles.container}>
      {isFocused ? <StatusBar style="light" /> : null}
      <ScrollView showsVerticalScrollIndicator={false}>
        <HeaderBeranda />

        <View style={styles.sections}>
          <BannerBerita items={banner} />
          <LayananRow />
          <BannerKbli />
          {/*<CekUsaha items={kbli} />*/}
          <View style={styles.indikator}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>Indikator Strategis</Text>
                <Text style={styles.sectionSub}>Kabupaten Gresik</Text>
              </View>
              <Pressable accessibilityRole="button"
                onPress={() => navigation.navigate('Data Strategis', { indicatorId: null })}>
                <Text style={styles.link}>Lihat Semua</Text>
              </Pressable>
            </View>
            {status === 'error' && (
              <Pressable accessibilityRole="button" onPress={retry}>
                <Text style={styles.link}>Data belum bisa dimuat. Coba lagi.</Text>
              </Pressable>
            )}
            {rows.map((row, index) => (
              <View key={index} style={styles.row}>
                {row.map((item) => {
                  const data = values.get(item.id);
                  const formatted = data && formatIndikator(item, data);
                  return (
                    <StatCard key={item.id} label={item.label} icon={item.icon}
                      value={formatted?.value ?? '—'}
                      badge={formatted ? [item.unit === 'jiwa' ? 'jiwa' : '', formatted.period].filter(Boolean).join(' · ')
                        : status === 'loading' ? 'Memuat…' : 'Belum tersedia'}
                      onPress={() => navigation.navigate('Data Strategis', { indicatorId: item.id })}
                    />
                  );
                })}
              </View>
            ))}
          </View>
        </View>
        <KartuPst />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  sections: { paddingTop: 16, paddingBottom: 32, gap: 24 },
  indikator: { paddingHorizontal: 24, gap: 16 },
  sectionHeading: { flex: 1 },
  sectionHeader: { gap: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontFamily: fonts.bold, fontSize: sizes.subheading, color: colors.black },
  sectionSub: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textDark, marginTop: 4 },
  link: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: colors.info },
  row: { flexDirection: 'row', gap: 16 },
});
