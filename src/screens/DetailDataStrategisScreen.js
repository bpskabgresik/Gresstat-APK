import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { useRef } from 'react';
import { exportPdrbCsv } from '../services/exportPdrbCsv';

const icons = {
  money: [require('../../assets/data-strategis/detail/money.svg'), 15.58, 18.38],
  clock: [require('../../assets/data-strategis/detail/clock.svg'), 18.67, 18.67],
  update: [require('../../assets/data-strategis/detail/update.svg'), 20, 20],
  history: [require('../../assets/data-strategis/detail/history.svg'), 24, 24],
  info: [require('../../assets/data-strategis/detail/info.svg'), 24, 24],
  check: [require('../../assets/data-strategis/detail/check.svg'), 24, 24],
  building: [require('../../assets/data-strategis/detail/building.svg'), 24, 24],
  download: [require('../../assets/data-strategis/detail/download.svg'), 13.33, 13.33],
  consult: [require('../../assets/data-strategis/detail/consult.svg'), 16.67, 15],
  back: [require('../../assets/data-strategis/detail/back.svg'), 28, 28],
};

const chart = require('../../assets/data-strategis/detail/chart.svg');

const history = [
  { period: '2026 Triwulan III', label: 'III ’26', value: 'Rp 84.218,4', growth: '+5,12%' },
  { period: '2026 Triwulan II', label: 'II ’26', value: 'Rp 82.940,1', growth: '+5,08%' },
  { period: '2026 Triwulan I', label: 'I ’26', value: 'Rp 81.120,5', growth: '+4,98%' },
  { period: '2025 Triwulan IV', label: 'IV ’25', value: 'Rp 79.850,2', growth: '+4,89%' },
  { period: '2025 Triwulan III', label: 'III ’25', value: 'Rp 78.200,6', growth: '+4,82%' },
  { period: '2025 Triwulan II', label: 'II ’25', value: 'Rp 76.910,0', growth: '+4,75%' },
];

const chartPeriods = [...history].reverse();

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function MetaChip({ icon, label }) {
  return (
    <View style={styles.chip}>
      <Icon name={icon} />
      <Text style={styles.caption}>{label}</Text>
    </View>
  );
}

function HistoryTable() {
  return (
    <View style={styles.section}>
      <View style={styles.iconRow}>
        <Icon name="history" />
        <Text style={styles.sectionTitle}>Data Historis</Text>
      </View>

      <View style={styles.table}>
        <View style={[styles.tableRow, styles.shaded]}>
          <Text style={[styles.caption, styles.periodCell, styles.tableHeading]}>
            Tahun / Triwulan
          </Text>
          <Text style={[styles.caption, styles.valueCell, styles.tableHeading]}>
            Nilai PDRB{'\n'}(Miliar)
          </Text>
          <Text style={[styles.caption, styles.growthCell, styles.tableHeading]}>
            Pertumbuhan
          </Text>
        </View>

        {history.map((item, index) => (
          <View
            key={item.period}
            style={[styles.tableRow, index % 2 === 1 && styles.shaded]}
          >
            <Text style={[styles.caption, styles.periodCell, index === 0 && styles.bold]}>
              {item.period}
            </Text>
            <Text style={[styles.caption, styles.valueCell, index === 0 && styles.bold]}>
              {item.value}
            </Text>
            <Text style={[styles.caption, styles.growthCell, index === 0 && styles.blueBold]}>
              {item.growth}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function DetailDataStrategisScreen({ navigation }) {
  const isFocused = useIsFocused();
  const isExporting = useRef(false);

  function openConsultation() {
    navigation.navigate('KonsultasiPst', {
      draft: 'Saya ingin berkonsultasi tentang data PDRB ADHB Kabupaten Gresik.',
    });
  }

  async function downloadCsv() {
    if (isExporting.current) {
      return;
    }

    isExporting.current = true;

    try {
      const fileName = await exportPdrbCsv(history);

      if (fileName) {
        Alert.alert('Unduh Berhasil', `${fileName}\n\nFile tersimpan di folder yang kamu pilih.`);
      }
    } catch (error) {
      Alert.alert(
        'Ekspor CSV gagal',
        error instanceof Error ? error.message : 'Coba pilih folder lain dan ulangi.',
      );
    } finally {
      isExporting.current = false;
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {isFocused && <StatusBar style="dark" />}

      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          onPress={() => navigation.goBack()}
          style={styles.backButton}
        >
          <Icon name="back" />
        </Pressable>
        <Text style={styles.sectionTitle}>Detail Indikator</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={[styles.body, styles.blueBold]}>Indikator Makro Ekonomi</Text>
          <Text style={styles.title}>Produk Domestik Regional Bruto (PDRB) ADHB</Text>

          <View style={styles.amountRow}>
            <Text style={styles.amount}>Rp 84.218,40</Text>
            <Text style={[styles.body, styles.bold]}>Miliar</Text>
          </View>

          <Text style={styles.growthPill}>+5,12% YoY</Text>

          <View style={styles.meta}>
            <MetaChip icon="clock" label="Frekuensi: Triwulan" />
            <MetaChip icon="update" label="Contoh Figma · Nov 2026" />
            <MetaChip icon="money" label="Satuan: Miliar Rupiah" />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.chartHeading}>
            <Text style={[styles.body, styles.bold]}>Tren 6 Triwulan Terakhir</Text>
            <Text style={styles.caption}>2025–2026</Text>
          </View>

          <Image
            source={chart}
            style={styles.chart}
            contentFit="contain"
            accessibilityLabel="Grafik contoh PDRB meningkat dari triwulan II 2025 hingga triwulan III 2026"
          />

          <View style={styles.chartLabels}>
            {chartPeriods.map((item, index) => (
              <Text
                key={item.period}
                style={[
                  styles.chartLabel,
                  index === chartPeriods.length - 1 && styles.blueBold,
                ]}
              >
                {'TW\n' + item.label}
              </Text>
            ))}
          </View>
        </View>

        <HistoryTable />

        <View style={styles.card}>
          <View style={styles.iconRow}>
            <Icon name="info" />
            <Text style={styles.sectionTitle}>Catatan Metodologi</Text>
          </View>
          <Text style={styles.body}>Konsep dan kegunaan PDRB atas dasar harga berlaku.</Text>

          <View style={styles.methodBox}>
            <View style={styles.iconRow}>
              <Icon name="check" />
              <Text style={styles.methodText}>
                PDRB ADHB mengukur nilai tambah barang dan jasa menggunakan harga pada tahun berjalan.
              </Text>
            </View>
            <View style={styles.iconRow}>
              <Icon name="building" />
              <Text style={styles.methodText}>
                Indikator ini membantu melihat struktur ekonomi dan kontribusi setiap lapangan usaha di Kabupaten Gresik.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={downloadCsv}
          style={[styles.actionButton, styles.downloadButton]}
        >
          <Icon name="download" />
          <Text style={styles.actionLabel}>Unduh CSV</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={openConsultation}
          style={styles.actionButton}
        >
          <Icon name="consult" />
          <Text style={styles.actionLabel}>Konsultasi</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 4,
  },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, gap: 20 },
  card: { backgroundColor: colors.white, borderRadius: 20, padding: 16, gap: 8 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.textDark },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  bold: { fontFamily: fonts.bold },
  blueBold: { fontFamily: fonts.bold, color: colors.primaryBlue },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  amount: { fontFamily: fonts.bold, fontSize: 32, color: colors.black },
  growthPill: {
    alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
    backgroundColor: colors.infoTint, color: colors.primaryBlue, fontFamily: fonts.bold, fontSize: 14,
  },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20, backgroundColor: colors.chipInactive,
  },
  chartHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 4 },
  chart: { width: '100%', aspectRatio: 356.25 / 148 },
  chartLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  chartLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark, textAlign: 'center' },
  section: { gap: 12 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  table: { borderRadius: 20, overflow: 'hidden' },
  tableRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, gap: 6 },
  shaded: { backgroundColor: colors.chipInactive },
  tableHeading: { fontFamily: fonts.bold, color: colors.black },
  periodCell: { flex: 1.2 },
  valueCell: { flex: 1, textAlign: 'right' },
  growthCell: { flex: 0.95, textAlign: 'right' },
  methodBox: { backgroundColor: colors.infoTint, borderRadius: 10, padding: 10, gap: 8, marginTop: 6 },
  methodText: { flex: 1, fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  actions: { flexDirection: 'row', gap: 12, paddingHorizontal: 24, paddingVertical: 12, backgroundColor: colors.background },
  actionButton: {
    flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 5, minHeight: 48, paddingHorizontal: 6, borderRadius: 8, backgroundColor: colors.primaryBlue,
  },
  downloadButton: { backgroundColor: colors.accent },
  actionLabel: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 14, color: colors.white, textAlign: 'center' },
});
