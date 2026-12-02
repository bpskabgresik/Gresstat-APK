import { useState } from 'react';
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
import RiwayatInflasi from '../components/RiwayatInflasi';
import GrafikPertumbuhan from '../components/GrafikPertumbuhan';
import { formatIndikator, indikatorStrategis } from '../data/indikatorStrategis';
import useBpsQuery from '../hooks/useBpsQuery';
import { getIndikatorStrategis, getRiwayatEkonomi, susunGrafikEkonomi } from '../services/indikatorStrategisBps';

const icons = {
  notification: [require('../../assets/data-strategis/notification.svg'), 24, 24],
  catalog: [require('../../assets/data-strategis/catalog.svg'), 24, 24],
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

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function IndicatorSummary({ item, row, status, navigation }) {
  const formatted = row && formatIndikator(item, row);

  function openSource() {
    Linking.openURL(row.url_sumber).catch(() => Alert.alert('Sumber belum bisa dibuka'));
  }

  return (
    <View style={styles.card}>
      <Text style={styles.metricBlue}>Kabupaten Gresik</Text>
      <Text style={styles.cardTitle}>{item.title}</Text>
      {row ? (
        <>
          <View style={styles.valueRow}>
            <Text style={styles.value}>{formatted.value}</Text>
            {item.unit === 'jiwa' && <Text style={styles.unit}>jiwa</Text>}
          </View>
          <Text style={styles.muted}>Periode {formatted.period}</Text>
          <Pressable accessibilityRole="button" style={styles.detailsButton}
            onPress={() => navigation.navigate('DetailInfografis', row.infografis_id
              ? { infographicId: row.infografis_id }
              : { indicatorId: item.id, period: row.periode })}>
            <Text style={styles.detailsText}>{row.infografis_id ? 'Lihat infografis BPS' : 'Lihat visual indikator'}</Text>
          </Pressable>
          <Pressable accessibilityRole="link" style={styles.detailsButton} onPress={openSource}>
            <Text style={styles.detailsText}>{item.id === 'inflasi' ? 'Buka sumber data' : 'Buka sumber BPS'}</Text>
          </Pressable>
        </>
      ) : (
        <Text style={styles.muted}>
          {status === 'loading' ? 'Memuat angka terbaru…' : 'Angka terbaru belum tersedia.'}
        </Text>
      )}
      {item.id === 'inflasi' && <RiwayatInflasi navigation={navigation} />}
      {item.id === 'ekonomi' && (
        <>
          <RiwayatEkonomi current={row} />
          <Pressable accessibilityRole="button" style={styles.detailsButton}
            onPress={() => navigation.navigate('Beranda', { screen: 'TabelStatistik' })}>
            <Text style={styles.detailsText}>Buka Tabel Statistik</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function RiwayatEkonomi({ current }) {
  const { items, status, retry } = useBpsQuery(getRiwayatEkonomi);
  const rows = susunGrafikEkonomi(items, current);
  const sources = [...new Set(rows.map((point) => point.source_url))]
    .filter((url) => url !== current?.url_sumber);

  return (
    <>
      <GrafikPertumbuhan rows={rows} />
      {status === 'loading' && <Text style={styles.muted}>Memuat riwayat dari Supabase…</Text>}
      {status === 'error' && (
        <Pressable accessibilityRole="button" style={styles.detailsButton} onPress={retry}>
          <Text style={styles.detailsText}>Coba muat ulang riwayat</Text>
        </Pressable>
      )}
      {sources.map((url, index) => (
        <Pressable key={url} accessibilityRole="link" style={styles.detailsButton}
          onPress={() => Linking.openURL(url).catch(() => Alert.alert('Sumber belum bisa dibuka'))}>
          <Text style={styles.detailsText}>
            {sources.length === 1 ? 'Sumber deret historis' : 'Sumber historis ' + (index + 1)}
          </Text>
        </Pressable>
      ))}
    </>
  );
}

export default function DataStrategisScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('semua');
  const [showFilters, setShowFilters] = useState(true);

  const selectedId = route.params?.indicatorId;
  const { items = [], status, message, retry } = useBpsQuery(getIndikatorStrategis, undefined, isFocused);
  const values = new Map(items.map((item) => [item.kode, item]));
  const searchTerm = query.trim().toLowerCase();
  const filtered = indikatorStrategis.filter((item) => {
    if (selectedId) return item.id === selectedId;
    const matchesCategory = category === 'semua' || item.categoryId === category;
    const keywords = item.id === 'ekonomi' ? 'pdrb' : item.categoryId;
    return matchesCategory && [item.title, item.label, keywords].join(' ').toLowerCase().includes(searchTerm);
  });

  function showAll() {
    setQuery('');
    setCategory('semua');
    navigation.setParams({ indicatorId: null });
  }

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
        {!selectedId && <View style={styles.searchSection}>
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
        </View>}

        <Text style={styles.sectionTitle}>Indikator Prioritas</Text>
        {selectedId && (
          <Pressable accessibilityRole="button" style={styles.detailsButton} onPress={showAll}>
            <Text style={styles.detailsText}>Tampilkan semua indikator</Text>
          </Pressable>
        )}
        {status === 'loading' && <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat indikator" />}
        {status === 'error' && (
          <View style={styles.card}>
            <Text style={styles.muted}>{message}</Text>
            <Pressable accessibilityRole="button" style={styles.detailsButton} onPress={retry}>
              <Text style={styles.detailsText}>Coba lagi</Text>
            </Pressable>
          </View>
        )}
        {filtered.filter((item) => status === 'ready' || item.id === 'ekonomi').map((item) => (
          <IndicatorSummary key={item.id} item={item} row={values.get(item.id)} status={status} navigation={navigation} />
        ))}
        {filtered.length === 0 && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Indikator tidak ditemukan</Text>
            {!selectedId && (
              <Pressable accessibilityRole="button" onPress={showAll}>
                <Text style={styles.detailsText}>Tampilkan semua indikator</Text>
              </Pressable>
            )}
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
