import { useState } from 'react';
import {
  Alert, Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ServiceTile, { ServiceDetailSheet } from '../components/ServiceTile';
import PanelLayanan from '../components/PanelLayanan';
import { katalogLayanan, kategoriLayanan } from '../data/katalogLayanan';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const gridGap = 10;

export default function DetailLayananScreen({ navigation }) {
  const focused = useIsFocused();
  const { fontScale } = useWindowDimensions();
  const [gridWidth, setGridWidth] = useState(0);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [selected, setSelected] = useState(null);

  const term = search.trim().toLowerCase();
  const results = katalogLayanan.filter((item) =>
    (category === 'Semua' || item.category === category) &&
    [item.label, item.category, item.description, item.id === 'antrian' ? 'antrian' : '']
      .join(' ').toLowerCase().includes(term),
  );

  const columns = gridWidth < 276 || fontScale >= 1.4 ? 2 : 3;
  const tileWidth = (gridWidth - gridGap * (columns - 1)) / columns;

  function openItem(item) {
    if (item.url && !item.route) {
      Linking.openURL(item.url).catch(() => Alert.alert('Laman belum bisa dibuka', 'Periksa koneksi internet dan coba lagi.'));
      return;
    }
    setSelected(item);
  }

  function closeItem() {
    setSelected(null);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {focused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={() => navigation.goBack()} style={styles.back}>
          <Image source={require('../../assets/layanan/kembali.svg')} style={styles.backIcon} contentFit="contain" />
        </Pressable>
        <View style={styles.heading}>
          <Text style={styles.title}>Layanan GresStat</Text>
          <Text style={styles.caption}>{katalogLayanan.length} layanan BPS Kabupaten Gresik</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.search}>
          <Image source={require('../../assets/data-strategis/search.svg')} style={styles.searchIcon} contentFit="contain" />
          <TextInput
            accessibilityLabel="Cari layanan BPS"
            placeholder="Cari layanan BPS..."
            placeholderTextColor={colors.textDark}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            autoCorrect={false}
            style={styles.input}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.filters}>
          {kategoriLayanan.map((label) => (
            <Pressable key={label} accessibilityRole="button" accessibilityState={{ selected: category === label }}
              style={[styles.chip, category === label && styles.activeChip]} onPress={() => setCategory(label)}>
              <Text style={[styles.chipText, category === label && styles.activeChipText]}>
                {label === 'Semua' ? 'Semua (' + katalogLayanan.length + ')' : label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.info}>
          <Image source={require('../../assets/layanan/verifikasi.svg')} style={styles.verification} contentFit="contain" />
          <View style={styles.heading}>
            <Text style={styles.infoTitle}>Layanan BPS Kabupaten Gresik</Text>
            <Text style={styles.caption}>Data, konsultasi, dan portal layanan statistik.</Text>
          </View>
        </View>

        <Text style={styles.title}>Daftar Layanan BPS</Text>
        <View style={styles.grid} onLayout={(event) => setGridWidth(event.nativeEvent.layout.width)}>
          {tileWidth > 0 && results.map((item) => (
            <ServiceTile key={item.id} item={item} style={{ width: tileWidth }} external={Boolean(item.url && !item.route)} onPress={() => openItem(item)} />
          ))}
          {results.length === 0 && <Text style={styles.caption}>Layanan tidak ditemukan.</Text>}
        </View>
      </ScrollView>

      {selected?.panel
        ? <PanelLayanan panel={selected.panel} onClose={closeItem} />
        : <ServiceDetailSheet item={selected} onClose={closeItem} navigation={navigation} />}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8 },
  back: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  backIcon: { width: 16, height: 16 },
  heading: { gap: 4, flex: 1 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  caption: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDark },
  content: { padding: 24, paddingTop: 12, gap: 12 },
  search: { flexDirection: 'row', minHeight: 52, borderRadius: 26, paddingHorizontal: 15, gap: 8, alignItems: 'center', backgroundColor: colors.chipInactive },
  searchIcon: { width: 24, height: 24 },
  input: { flex: 1, minWidth: 0, minHeight: 44, fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  filters: { gap: 8 },
  chip: { minHeight: 38, justifyContent: 'center', borderRadius: 20, paddingHorizontal: 14, backgroundColor: colors.chipInactive },
  activeChip: { backgroundColor: colors.primaryBlue },
  chipText: { fontFamily: fonts.regular, color: colors.textDark, fontSize: 14 },
  activeChipText: { fontFamily: fonts.bold, color: colors.white },
  info: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 18, padding: 16, backgroundColor: colors.infoTint, marginVertical: 6 },
  verification: { width: 28, height: 28 },
  infoTitle: { fontFamily: fonts.bold, color: colors.primaryBlue, fontSize: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: gridGap },
});
