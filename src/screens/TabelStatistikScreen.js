import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ScreenHeader from '../components/ScreenHeader';
import useBpsQuery from '../hooks/useBpsQuery';
import { exportCsv } from '../services/exportCsv';
import { RUMPUN, barisEkspor, formatNilai, getDaftarTabel, getTabel, susunTabel } from '../services/tabelStatistikBps';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

const GARIS = '#C3C6D7';
const HALAMAN = 30;

function Chip({ label, active, onPress, count }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>
        {label}{Number.isFinite(count) ? ' (' + count + ')' : ''}
      </Text>
    </Pressable>
  );
}

function Step({ number, title, info }) {
  return (
    <View style={styles.stepRow}>
      <View style={styles.stepLeft}>
        <View style={styles.badge}><Text style={styles.badgeText}>{number}</Text></View>
        <Text style={styles.stepTitle}>{title}</Text>
      </View>
      {info ? <Text style={styles.stepInfoBlue}>{info}</Text> : null}
    </View>
  );
}

async function bukaTautan(url) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Laman belum bisa dibuka', 'Periksa koneksi internet dan coba lagi.');
  }
}

function TabelData({ varId, navigation }) {
  const { items, status, message, retry } = useBpsQuery(getTabel, varId);
  const tabel = items?.[0];
  const [turvar, setTurvar] = useState(null);
  const sedangEkspor = useRef(false);
  const susunan = useMemo(() => (tabel ? susunTabel(tabel, turvar ?? undefined) : null), [tabel, turvar]);

  if (status === 'loading') return <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat tabel" />;
  if (status === 'error' || !tabel) {
    return (
      <View style={styles.kosong}>
        <Text style={styles.kosongText}>{message ?? 'Tabel tidak ditemukan.'}</Text>
        {status === 'error' && <Pressable accessibilityRole="button" onPress={retry}><Text style={styles.link}>Coba lagi</Text></Pressable>}
      </View>
    );
  }

  const ukuran = tabel.unit ? 'Satuan: ' + tabel.unit : null;
  const rincian = susunan.measures.find((item) => item.val === (turvar ?? susunan.measures[0]?.val));
  const judulLengkap = tabel.title + (rincian ? ' — ' + rincian.label : '');

  async function unduh() {
    if (sedangEkspor.current) return;
    sedangEkspor.current = true;
    try {
      const nama = await exportCsv('Tabel_BPS_Gresik_' + tabel.id, barisEkspor(tabel, susunan));
      if (nama) Alert.alert('Unduhan tersimpan', nama + '\n\nBerkas tersimpan di folder yang Anda pilih.');
    } catch (error) {
      Alert.alert('Ekspor CSV gagal', error instanceof Error ? error.message : 'Coba pilih folder lain dan ulangi.');
    } finally {
      sedangEkspor.current = false;
    }
  }

  async function salin() {
    const teks = barisEkspor(tabel, susunan).map((row) => row.join('\t')).join('\n');
    try {
      const ok = await Clipboard.setStringAsync(judulLengkap + '\n' + teks + '\nSumber: BPS Kabupaten Gresik, ' + tabel.url);
      Alert.alert(ok ? 'Tabel tersalin' : 'Tabel belum tersalin', ok ? 'Tempel ke spreadsheet atau dokumen.' : undefined);
    } catch {
      Alert.alert('Tabel belum tersalin');
    }
  }

  function bagikan() {
    const kolomAkhir = susunan.columns.length - 1;
    const ringkasan = susunan.rows.slice(0, 5).map((row) =>
      row.label + ': ' + formatNilai(row.values[kolomAkhir]) + (tabel.unit ? ' ' + tabel.unit : '')).join('\n');
    Share.share({
      message: judulLengkap + ' (' + (susunan.columns[kolomAkhir]?.label ?? '') + ')\n' + ringkasan +
        '\n\nSumber: BPS Kabupaten Gresik\n' + tabel.url,
    }).catch(() => Alert.alert('Tabel belum dapat dibagikan'));
  }

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{tabel.title}</Text>
      <Text style={styles.sectionSub}>
        {[tabel.subject, ukuran, tabel.updated ? 'Diperbarui BPS ' + tabel.updated : null].filter(Boolean).join(' • ')}
      </Text>

      {susunan.measures.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {susunan.measures.map((item) => (
            <Chip key={item.val} label={item.label} active={item.val === (turvar ?? susunan.measures[0].val)}
              onPress={() => setTurvar(item.val)} />
          ))}
        </ScrollView>
      )}

      {susunan.rows.length === 0 ? (
        <Text style={styles.kosongText}>Tabel ini belum berisi angka untuk tahun terbaru.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator style={styles.tableBox}>
          <View>
            <View style={[styles.tr, styles.trHead]}>
              <Text style={[styles.cell, styles.cellFirst, styles.bold]}>{susunan.rowHeader}</Text>
              {susunan.columns.map((col, index) => (
                <Text key={col.key} style={[styles.cell, styles.cellNum, styles.bold, index === susunan.columns.length - 1 && styles.cellLast]}>
                  {col.label}
                </Text>
              ))}
            </View>
            {susunan.rows.map((row) => (
              <View key={row.key} style={styles.tr}>
                <Text style={[styles.cell, styles.cellFirst]}>{row.label}</Text>
                {row.values.map((value, index) => (
                  <Text key={susunan.columns[index].key}
                    style={[styles.cell, styles.cellNum, index === row.values.length - 1 && styles.cellLast]}>
                    {formatNilai(value)}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <Text style={styles.catatan}>
        Menampilkan hingga 3 tahun terbaru{tabel.years.length ? ' dari ' + Math.min(...tabel.years) + '–' + Math.max(...tabel.years) : ''}.
        {' '}Deret lengkap tersedia di situs BPS.
      </Text>
      {tabel.notes ? <Text style={styles.catatan}>Catatan: {tabel.notes}</Text> : null}
      {tabel.definition ? <Text style={styles.catatan}>Definisi: {tabel.definition}</Text> : null}

      <Pressable accessibilityRole="button" style={styles.unduh} onPress={unduh}>
        <Text style={styles.unduhText}>Unduh Data (.csv)</Text>
      </Pressable>
      <View style={styles.aksiRow}>
        <Pressable accessibilityRole="button" style={styles.aksi} onPress={salin}>
          <Text style={styles.aksiText}>Salin Tabel</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={styles.aksi} onPress={bagikan}>
          <Text style={styles.aksiText}>Bagikan</Text>
        </Pressable>
        <Pressable accessibilityRole="link" style={styles.aksi} onPress={() => bukaTautan(tabel.url)}>
          <Text style={styles.aksiText}>Buka di BPS</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" style={styles.supportBtn}
        onPress={() => navigation.navigate('KonsultasiPst', { draft: 'Saya ingin bertanya tentang tabel "' + tabel.title + '" Kabupaten Gresik.' })}>
        <Text style={styles.supportBtnText}>Tanya PST tentang tabel ini</Text>
      </Pressable>
    </View>
  );
}

export default function TabelStatistikScreen({ navigation, route }) {
  const focused = useIsFocused();
  const [varId, setVarId] = useState(route.params?.varId ?? null);
  const [rumpun, setRumpun] = useState(1);
  const [subjek, setSubjek] = useState('');
  const [query, setQuery] = useState('');
  const [batas, setBatas] = useState(HALAMAN);
  const { items = [], status, message, retry } = useBpsQuery(getDaftarTabel);

  const perRumpun = useMemo(() => Object.fromEntries(RUMPUN.map((item) =>
    [item.id, items.filter((tabel) => tabel.groupId === item.id).length])), [items]);
  const term = query.trim().toLowerCase();
  // Pencarian berlaku untuk semua rumpun; tanpa kata kunci, daftar mengikuti rumpun dan subjek.
  const dalamRumpun = items.filter((tabel) => term || tabel.groupId === rumpun);
  const subjekList = [...new Set(dalamRumpun.map((tabel) => tabel.subject))];
  const hasil = dalamRumpun.filter((tabel) => (!subjek || tabel.subject === subjek) &&
    (!term || (tabel.title + ' ' + tabel.subject).toLowerCase().includes(term)));

  function pilihRumpun(id) {
    setRumpun(id);
    setSubjek('');
    setBatas(HALAMAN);
  }

  function kembali() {
    if (varId && !route.params?.varId) setVarId(null);
    else navigation.goBack();
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {focused && <StatusBar style="dark" />}
      <ScreenHeader title="Data Tabel Statistik" subtitle="WebAPI BPS Kabupaten Gresik" onBack={kembali} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {varId ? (
          <>
            {!route.params?.varId && (
              <Pressable accessibilityRole="button" onPress={() => setVarId(null)}>
                <Text style={styles.link}>‹ Pilih tabel lain</Text>
              </Pressable>
            )}
            <Step number="3" title="Tabel Data" info={'Var ' + varId} />
            <TabelData varId={varId} navigation={navigation} />
          </>
        ) : (
          <>
            <View style={styles.block}>
              <Step number="1" title="Pilih Rumpun Sektor" info={items.length ? items.length + ' tabel tersedia' : null} />
              <View style={styles.rumpunRow}>
                {RUMPUN.map((item) => (
                  <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: rumpun === item.id && !term }}
                    onPress={() => pilihRumpun(item.id)} style={[styles.rumpun, rumpun === item.id && !term && styles.rumpunActive]}>
                    <Text style={[styles.rumpunText, rumpun === item.id && !term && styles.rumpunTextActive]}>{item.label}</Text>
                    <Text style={[styles.rumpunCount, rumpun === item.id && !term && styles.rumpunTextActive]}>
                      {status === 'ready' ? perRumpun[item.id] + ' tabel' : '…'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.block}>
              <Step number="2" title="Pilih Indikator Tabel" info={status === 'ready' ? hasil.length + ' tabel' : null} />
              <TextInput style={styles.search} value={query} onChangeText={(text) => { setQuery(text); setBatas(HALAMAN); }}
                placeholder="Cari tabel (mis. penduduk, inflasi, IPM)…" placeholderTextColor={colors.textDark}
                accessibilityLabel="Cari tabel statistik" returnKeyType="search" autoCorrect={false} />
              {subjekList.length > 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                  <Chip label="Semua subjek" active={!subjek} onPress={() => setSubjek('')} />
                  {subjekList.map((nama) => (
                    <Chip key={nama} label={nama} active={subjek === nama}
                      count={dalamRumpun.filter((tabel) => tabel.subject === nama).length}
                      onPress={() => { setSubjek(nama); setBatas(HALAMAN); }} />
                  ))}
                </ScrollView>
              )}

              {status === 'loading' && <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat daftar tabel" />}
              {status === 'error' && (
                <View style={styles.kosong}>
                  <Text style={styles.kosongText}>{message}</Text>
                  <Pressable accessibilityRole="button" onPress={retry}><Text style={styles.link}>Coba lagi</Text></Pressable>
                </View>
              )}
              {status === 'ready' && hasil.length === 0 && (
                <View style={styles.kosong}>
                  <Text style={styles.kosongText}>
                    {items.length ? 'Tidak ada tabel yang cocok.' : 'Tabel statistik belum disinkronkan dari WebAPI BPS.'}
                  </Text>
                </View>
              )}
              {hasil.slice(0, batas).map((tabel) => (
                <Pressable key={tabel.id} accessibilityRole="button" onPress={() => setVarId(tabel.id)} style={styles.indikator}>
                  <Text style={styles.indikatorText}>{tabel.title}</Text>
                  <Text style={styles.indikatorMeta}>
                    {[tabel.subject, tabel.unit, tabel.years.length ? 'Tahun ' + Math.min(...tabel.years) + '–' + Math.max(...tabel.years) : null]
                      .filter(Boolean).join(' • ')}
                  </Text>
                </Pressable>
              ))}
              {hasil.length > batas && (
                <Pressable accessibilityRole="button" onPress={() => setBatas((n) => n + HALAMAN)} style={styles.more}>
                  <Text style={styles.link}>Tampilkan {Math.min(HALAMAN, hasil.length - batas)} tabel lagi</Text>
                </Pressable>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 24, paddingBottom: 32, gap: 16 },
  block: { gap: 12 },
  stepRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  stepLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  badge: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.white },
  stepTitle: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textDark },
  stepInfoBlue: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.primaryBlue },
  rumpunRow: { flexDirection: 'row', gap: 8 },
  rumpun: { flex: 1, minHeight: 72, backgroundColor: colors.white, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, gap: 2 },
  rumpunActive: { backgroundColor: colors.primaryBlue },
  rumpunText: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark, textAlign: 'center' },
  rumpunCount: { fontFamily: fonts.bold, fontSize: 11, color: colors.textDark },
  rumpunTextActive: { fontFamily: fonts.bold, color: colors.white },
  search: { backgroundColor: colors.white, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 10, fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.black },
  chips: { gap: 8 },
  chip: { backgroundColor: '#E5E8EC', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  chipActive: { backgroundColor: '#004AC6' },
  chipText: { fontFamily: fonts.regular, fontSize: 12, color: '#181C1F' },
  chipTextActive: { color: colors.white, fontFamily: fonts.bold },
  indikator: { backgroundColor: colors.white, borderWidth: 1, borderColor: GARIS, borderRadius: 12, padding: 14, gap: 4 },
  indikatorText: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.black },
  indikatorMeta: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
  more: { alignItems: 'center', paddingVertical: 10 },
  link: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.primaryBlue },
  section: { backgroundColor: colors.white, borderWidth: 1, borderColor: GARIS, borderRadius: 16, padding: 14, gap: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: '#181C1F' },
  sectionSub: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
  tableBox: { borderWidth: 1, borderColor: '#E5E8EC', borderRadius: 12 },
  tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#EBEEF2' },
  trHead: { backgroundColor: colors.chipInactive },
  cell: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark, paddingVertical: 10, paddingHorizontal: 8 },
  cellFirst: { width: 170, color: colors.black },
  cellNum: { width: 96, textAlign: 'right' },
  cellLast: { color: colors.primaryBlue, backgroundColor: colors.infoTint },
  bold: { fontFamily: fonts.bold, color: colors.black },
  catatan: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
  unduh: { backgroundColor: colors.primaryBlue, borderRadius: 12, alignItems: 'center', paddingVertical: 12 },
  unduhText: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.white },
  aksiRow: { flexDirection: 'row', gap: 8 },
  aksi: { flex: 1, backgroundColor: colors.chipInactive, borderRadius: 20, alignItems: 'center', paddingVertical: 11 },
  aksiText: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.black },
  supportBtn: { borderWidth: 1, borderColor: colors.primaryBlue, borderRadius: 12, alignItems: 'center', paddingVertical: 11 },
  supportBtnText: { fontFamily: fonts.bold, fontSize: sizes.caption, color: colors.primaryBlue },
  kosong: { backgroundColor: colors.white, borderRadius: 12, padding: 16, gap: 8 },
  kosongText: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textSecondary ?? colors.textDark },
});
