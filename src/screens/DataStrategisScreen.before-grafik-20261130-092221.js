import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { getPertumbuhanEkonomi } from '../services/indikatorPublik';

const icons = {
  notification: [require('../../assets/data-strategis/notification.svg'), 24, 24],
  catalog: [require('../../assets/data-strategis/catalog.svg'), 24, 24],
  next: [require('../../assets/data-strategis/next.svg'), 24, 24],
  industry: [require('../../assets/data-strategis/industry.svg'), 20, 20],
  health: [require('../../assets/data-strategis/health.svg'), 17.24, 15.42],
  growth: [require('../../assets/data-strategis/growth.svg'), 17, 17],
  filter: [require('../../assets/data-strategis/filter.svg'), 18, 16],
  microphone: [require('../../assets/data-strategis/microphone.svg'), 24, 24],
  search: [require('../../assets/data-strategis/search.svg'), 24, 24],
};

const categories = [
  { id: 'semua', label: 'Semua Data' },
  { id: 'kependudukan', label: 'Data Kependudukan' },
  { id: 'ekonomi', label: 'Data Ekonomi' },
  { id: 'sosial', label: 'Data Sosial' },
];

const indicators = [
  {
    id: 'pdrb',
    categoryId: 'ekonomi',
    category: 'Ekonomi',
    title: 'PDRB ADHB Gresik',
    value: 'Rp 84,2',
    unit: 'Triliun',
    change: '+0,34%',
    metricIcon: 'growth',
    metric: 'Pertumbuhan 5,12%',
    comparison: 'Tahun ke Tahun',
    note: 'Kontributor: Industri Pengolahan',
  },
  {
    id: 'penduduk',
    categoryId: 'kependudukan',
    category: 'Kependudukan',
    title: 'Jumlah Penduduk',
    value: '1.311.214',
    unit: 'Jiwa',
    change: '+1,08/th',
    metric: 'Rasio jenis kelamin: 102,1',
    comparison: 'Kepadatan: 1.102/km²',
    note: '18 Kecamatan terdata',
  },
  {
    id: 'ipm',
    categoryId: 'sosial',
    category: 'Sosial',
    title: 'Indeks Pengembangan Manusia (IPM)',
    value: '76,85',
    unit: 'poin indeks',
    change: '+1,08/th',
    metricIcon: 'health',
    metric: 'UHH: 7,34 Tahun',
    comparison: 'HLS: 13,84 Tahun',
    note: 'Rata-rata lama sekolah: 9,38 tahun',
  },
];

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function IndicatorCard({ item, navigation }) {
  function showSummary() {
    if (item.id === 'pdrb') {
      navigation.navigate('DetailDataStrategis');
      return;
    }

    Alert.alert(
      item.title,
      `${item.value} ${item.unit}\n\n${item.metric}\n${item.comparison}\n${item.note}\n\nData contoh Figma.`,
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.between}>
        <View style={styles.cardHeading}>
          <Text style={styles.categoryLabel}>{item.category}</Text>
          <Text style={styles.cardTitle}>{item.title}</Text>
        </View>
        <Text style={styles.change}>{item.change}</Text>
      </View>

      <View style={styles.valueRow}>
        <Text style={styles.value}>{item.value}</Text>
        <Text style={styles.unit}>{item.unit}</Text>
      </View>

      <View style={styles.metrics}>
        <View style={styles.iconRow}>
          {item.metricIcon && <Icon name={item.metricIcon} />}
          <Text style={item.metricIcon ? styles.metricBlue : styles.metricBlack}>
            {item.metric}
          </Text>
        </View>
        <Text style={styles.muted}>{item.comparison}</Text>
      </View>

      <View style={styles.between}>
        <View style={styles.noteRow}>
          <Icon name="industry" />
          <Text style={styles.note}>{item.note}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Rincian Data ${item.title}`}
          onPress={showSummary}
          style={styles.detailsButton}
        >
          <Text style={styles.detailsText}>Rincian Data</Text>
          <Icon name="next" />
        </Pressable>
      </View>
    </View>
  );
}

function OfficialIndicatorCard() {
  const [result, setResult] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      if (controller.signal.aborted) return;
      setResult({ status: 'error', message: 'Koneksi ke Supabase habis waktu.' });
      controller.abort();
    }, 12000);

    getPertumbuhanEkonomi(controller.signal)
      .then((row) => {
        if (!controller.signal.aborted) {
          setResult(row ? { status: 'ready', row } : { status: 'empty' });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setResult({ status: 'error', message: error.message });
        }
      })
      .finally(() => clearTimeout(timeout));

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [attempt]);

  function retry() {
    setResult({ status: 'loading' });
    setAttempt((count) => count + 1);
  }

  const { row, status, message } = result;

  return (
    <View style={styles.card}>
      <Text style={styles.metricBlue}>Data BPS · Kabupaten Gresik</Text>
      <Text style={styles.cardTitle}>{row?.indicators.name ?? 'Pertumbuhan Ekonomi'}</Text>
      {status === 'loading' && <ActivityIndicator color={colors.primaryBlue} />}
      {status === 'empty' && <Text style={styles.muted}>Belum ada data untuk indikator ini.</Text>}
      {status === 'error' && <Text style={styles.muted}>{message}</Text>}
      {(status === 'error' || status === 'empty') && (
        <Pressable accessibilityRole="button" style={styles.detailsButton} onPress={retry}>
          <Text style={styles.detailsText}>Coba lagi</Text>
        </Pressable>
      )}
      {status === 'ready' && (
        <>
          <View style={styles.valueRow}>
            <Text style={styles.value}>
              {Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(row.value)}%
            </Text>
          </View>
          <Text style={styles.muted}>Periode: {row.reference_year}</Text>
          <Pressable
            accessibilityRole="link"
            style={styles.detailsButton}
            onPress={() => Linking.openURL(row.source_url).catch(() => Alert.alert('Sumber belum bisa dibuka'))}
          >
            <Text style={styles.detailsText}>Buka sumber BPS</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

export default function DataStrategisScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('semua');
  const [showFilters, setShowFilters] = useState(true);

  const searchTerm = query.trim().toLowerCase();
  const showOfficial = (category === 'semua' || category === 'ekonomi') &&
    'pertumbuhan ekonomi kabupaten gresik bps'.includes(searchTerm);
  const filtered = indicators.filter((item) => {
    const matchesCategory = category === 'semua' || item.categoryId === category;
    const searchableText = `${item.title} ${item.category}`.toLowerCase();
    return matchesCategory && searchableText.includes(searchTerm);
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      {isFocused && <StatusBar style="light" />}

      <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
        <Image
          source={require('../../assets/header-bg.png')}
          contentFit="cover"
          style={styles.headerPattern}
        />
        <View style={styles.between}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.logo}
            contentFit="contain"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifikasi"
            style={styles.iconButton}
            onPress={() => Alert.alert('Notifikasi', 'Layar notifikasi akan ditambahkan pada tahap berikutnya.')}
          >
            <Icon name="notification" />
          </Pressable>
        </View>
        <Text style={styles.headerTitle}>Data Strategis Daerah</Text>
        <Text style={styles.headerSubtitle}>
          Indikator Makro & Statistik Prioritas Kabupaten Gresik
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Icon name="search" />
            <TextInput
              accessibilityLabel="Cari indikator"
              style={styles.searchInput}
              placeholder="Cari Indikator (PDRB, IPM...)"
              placeholderTextColor={colors.textDark}
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
              autoCorrect={false}
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Pencarian suara"
              style={styles.iconButton}
              onPress={() => Alert.alert('Pencarian suara', 'Untuk saat ini, tulis kata kunci di kolom pencarian.')}
            >
              <Icon name="microphone" />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tampilkan atau sembunyikan kategori"
              accessibilityState={{ expanded: showFilters }}
              onPress={() => setShowFilters((visible) => !visible)}
              style={styles.iconButton}
            >
              <Icon name="filter" />
            </Pressable>
          </View>

          {showFilters && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.chips}
            >
              {categories.map((item) => {
                const selected = category === item.id;

                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setCategory(item.id)}
                    style={[styles.chip, selected && styles.selectedChip]}
                  >
                    <Text style={[styles.muted, selected && styles.selectedChipText]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        <Text style={styles.sectionTitle}>Indikator Prioritas</Text>
        {showOfficial && <OfficialIndicatorCard />}
        {filtered.length > 0 && <Text style={styles.caption}>Contoh dari desain Figma</Text>}

        {filtered.map((item) => (
          <IndicatorCard key={item.id} item={item} navigation={navigation} />
        ))}

        {filtered.length === 0 && !showOfficial && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Indikator tidak ditemukan</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setQuery('');
                setCategory('semua');
              }}
            >
              <Text style={styles.detailsText}>Tampilkan semua indikator</Text>
            </Pressable>
          </View>
        )}

        <View style={[styles.card, styles.catalog]}>
          <View style={styles.iconRow}>
            <Icon name="catalog" />
            <Text style={styles.catalogTitle}>Katalog Statistik Terpadu</Text>
          </View>
          <Text style={styles.muted}>BPS Kabupaten Gresik</Text>
          <Text style={styles.catalogLinks}>
            Satu Data Gresik  |  BPS Provinsi Jawa Timur
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingBottom: 24 },
  header: {
    backgroundColor: colors.primaryDark,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
    overflow: 'hidden',
    paddingHorizontal: 26,
    paddingBottom: 34,
    gap: 8,
  },
  headerPattern: { ...StyleSheet.absoluteFillObject, opacity: 0.25 },
  logo: { width: 88, height: 39, marginBottom: 8 },
  headerTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.background },
  headerSubtitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.borderStrong },
  content: { paddingHorizontal: 24, paddingTop: 24, gap: 19 },
  searchSection: { gap: 8 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    minHeight: 54, paddingLeft: 15, paddingRight: 10,
    borderRadius: 40, backgroundColor: colors.chipInactive,
  },
  searchInput: {
    flex: 1, minWidth: 0, paddingVertical: 10,
    fontFamily: fonts.regular, fontSize: 16, color: colors.black,
  },
  iconButton: { width: 40, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  chips: { gap: 8 },
  chip: {
    backgroundColor: colors.chipInactive, borderRadius: 20,
    paddingHorizontal: 20, paddingVertical: 10,
  },
  selectedChip: { backgroundColor: colors.primaryBlue },
  selectedChipText: { fontFamily: fonts.bold, color: colors.white },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  card: { backgroundColor: colors.white, borderRadius: 20, padding: 20, gap: 14 },
  cardHeading: { flex: 1, alignItems: 'flex-start', gap: 4 },
  categoryLabel: {
    backgroundColor: colors.chipInactive, paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: 5,
    fontFamily: fonts.regular, fontSize: 12, color: colors.black,
  },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  change: {
    backgroundColor: colors.background, paddingHorizontal: 10,
    paddingVertical: 5, borderRadius: 5,
    fontFamily: fonts.bold, fontSize: 12, color: colors.accent,
  },
  valueRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 8 },
  value: { fontFamily: fonts.bold, fontSize: 32, color: colors.black },
  unit: { fontFamily: fonts.bold, fontSize: 20, color: colors.textDark },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metricBlue: { fontFamily: fonts.bold, fontSize: 14, color: colors.primaryBlue },
  metricBlack: { fontFamily: fonts.regular, fontSize: 14, color: colors.black },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDark },
  noteRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  note: { flex: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.textDark },
  detailsButton: { flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  detailsText: { fontFamily: fonts.bold, fontSize: 16, color: colors.primaryBlue },
  catalog: { alignItems: 'center', gap: 8 },
  catalogTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.textDark },
  catalogLinks: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark, textAlign: 'center' },
});
