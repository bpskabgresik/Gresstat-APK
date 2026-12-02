import { useCallback, useRef, useState } from 'react';
import { View, Text, ScrollView, Pressable, Share, Alert, StyleSheet, Platform, RefreshControl } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import ScreenHeader from '../components/ScreenHeader';
import { rumpun } from '../data/tabelPDRB';
import { getPdrbBps, susunPdrb, buatCsv } from '../services/pdrbBps';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

const GARIS = '#C3C6D7';
const formatter = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const format = n => formatter.format(n);

export default function TabelPdrbDetail({ onBack }) {
  const navigation = useNavigation();
  const [pilih, setPilih] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [table, setTable] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const reload = () => setAttempt(n => n + 1);

  useFocusEffect(useCallback(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    getPdrbBps({ signal: controller.signal }).then(susunPdrb).then(next => {
      if (!controller.signal.aborted) setTable(next);
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message || 'Tabel gagal dimuat.');
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]));

  const { tahun = [], baris = [], total, status = [] } = table || {};
  const last = tahun.length - 1;
  const periode = tahun.length > 1 ? tahun[0] + '–' + tahun[last] : String(tahun[0] ?? '');
  const terbesar = baris.reduce((best, row) =>
    !best || row.nilai[last] > best.nilai[last] ? row : best, null);
  const previous = tahun[last - 1] === tahun[last] - 1 ? total?.nilai[last - 1] : null;
  const growth = previous > 0 ? (total.nilai[last] / previous - 1) * 100 : null;

  async function bagikan() {
    try {
      await Share.share({ message: 'PDRB ADHK 2010 Kabupaten Gresik ' + tahun[last] +
        ': Rp' + format(total.nilai[last]) + ' miliar. ' + status[last] + ' (BPS Kabupaten Gresik).' });
    } catch { Alert.alert('Tabel belum dapat dibagikan'); }
  }

  async function salinApi() {
    try {
      const copied = await Clipboard.setStringAsync(JSON.stringify({
        satuan: 'Miliar Rupiah', tahun_dasar: 2010, ...table,
      }, null, 2));
      Alert.alert(copied ? 'JSON tabel tersalin' : 'JSON belum tersalin');
    } catch { Alert.alert('JSON belum tersalin'); }
  }

  async function unduh() {
    if (saveLock.current || !table) return;
    saveLock.current = true;
    setSaving(true);
    let cleanup;
    try {
      const filename = 'PDRB_ADHK_Gresik_' + periode.replace('–', '-') + '.csv';
      const csv = buatCsv(table);
      if (Platform.OS === 'web') {
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = filename;
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else if (Platform.OS === 'android') {
        const saf = FileSystem.StorageAccessFramework;
        const result = await saf.requestDirectoryPermissionsAsync();
        if (!result.granted) return;
        const uri = await saf.createFileAsync(result.directoryUri, filename.slice(0, -4), 'text/csv');
        cleanup = uri;
        await FileSystem.writeAsStringAsync(uri, csv);
        cleanup = undefined;
        Alert.alert('CSV tersimpan', 'Berkas tersimpan di folder yang kamu pilih.');
      } else {
        if (!FileSystem.cacheDirectory || !(await Sharing.isAvailableAsync())) {
          throw new Error('Menu penyimpanan berkas tidak tersedia.');
        }
        const uri = FileSystem.cacheDirectory + filename;
        cleanup = uri;
        await FileSystem.writeAsStringAsync(uri, csv);
        await Sharing.shareAsync(uri, { mimeType: 'text/csv', UTI: 'public.comma-separated-values-text' });
      }
    } catch (err) {
      Alert.alert('Ekspor CSV gagal', err.message || 'Silakan coba lagi.');
    } finally {
      if (cleanup) await FileSystem.deleteAsync(cleanup, { idempotent: true }).catch(() => {});
      saveLock.current = false;
      setSaving(false);
    }
  }

return (
<View style={styles.container}>
<StatusBar style="dark" />
<ScreenHeader
title="Data Tabel Statistik"
subtitle="Layanan Resmi BPS Gresik"
onBack={onBack ?? (() => navigation.goBack())}
/>

  <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} />} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
    <View style={styles.block}>
      <View style={styles.stepRow}>
        <View style={styles.stepLeft}>
          <View style={styles.badge}><Text style={styles.badgeText}>1</Text></View>
          <Text style={styles.stepTitle}>Pilih Rumpun Sektor</Text>
        </View>
        <Text style={styles.stepInfo}>3 Sektor Tersedia</Text>
      </View>
      <View style={styles.rumpunRow}>
        {rumpun.map((nama, i) => (
          <Pressable
            key={nama}
            onPress={() => setPilih(i)}
            style={[styles.rumpun, i === pilih && styles.rumpunActive]}
          >
            <Text style={[styles.rumpunText, i === pilih && styles.rumpunTextActive]}>{nama}</Text>
          </Pressable>
        ))}
      </View>
    </View>

    {pilih !== 0 ? (
      <View style={styles.kosong}>
        <Text style={styles.kosongText}>Indikator untuk rumpun ini akan tersedia setelah data BPS disambungkan.</Text>
      </View>
    ) : (
      <>
        <View style={styles.block}>
          <View style={styles.stepRow}>
            <View style={styles.stepLeft}>
              <View style={styles.badge}><Text style={styles.badgeText}>2</Text></View>
              <Text style={styles.stepTitle}>Pilih Indikator Tabel</Text>
            </View>
            <Text style={styles.stepInfoBlue}>1 Indikator Tersedia</Text>
          </View>
          <View style={styles.indikator}>
            <Text style={styles.indikatorText}>PDRB Menurut Lapangan Usaha (ADHK 2010)</Text>
          </View>
          <View style={styles.tagRow}>
            <View style={[styles.tag, styles.tagActive]}><Text style={styles.tagActiveText}>Deret Berkala 17 sektor</Text></View>
            <View style={styles.tag}><Text style={styles.tagText}>Tahun Dasar 2010</Text></View>
            <View style={styles.tag}><Text style={styles.tagText}>Satuan Miliar Rp</Text></View>
          </View>
        </View>

        {error ? <Pressable style={styles.kosong} onPress={reload}>
          <Text style={styles.kosongText}>{error} Ketuk untuk mencoba lagi.</Text>
        </Pressable> : null}
        {!table && !error && <Text style={styles.catatan}>{loading ? 'Memuat tabel BPS…' : 'Data PDRB belum tersedia.'}</Text>}
        {table && <>
        <View style={styles.cardRow}>
          <View style={styles.mini}>
            <Text style={styles.miniLabel}>Total PDRB ADHK ({tahun[last]})</Text>
            <Text style={styles.miniValue}>Rp{format(total.nilai[last])} miliar</Text>
            {growth !== null && <Text style={styles.miniNote}>{format(growth)}% dibanding {tahun[last - 1]}</Text>}
          </View>
          <View style={styles.mini}>
            <Text style={styles.miniLabel}>Sektor terbesar (ADHK)</Text>
            <Text style={[styles.miniValue, { color: colors.primaryBlue }]}>{terbesar.nama}</Text>
            {total.nilai[last] > 0 && <Text style={styles.miniNote}>{format(100 * terbesar.nilai[last] / total.nilai[last])}% dari total ADHK</Text>}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PDRB ADHK Menurut Lapangan Usaha Kab. Gresik</Text>
          <Text style={styles.sectionSub}>Harga Konstan 2010 • Nilai dalam Miliar Rupiah</Text>

          <View style={styles.periode}>
            <Text style={styles.periodeLabel}>Periode:</Text>
            <View style={styles.periodeChip}><Text style={styles.periodeChipText}>{periode}</Text></View>
            <Text style={styles.periodeLabel}>Tahunan</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableBox}>
            <View>
              <View style={[styles.tr, styles.trHead]}>
                <Text style={[styles.cell, styles.cellFirst, styles.bold]}>Lapangan Usaha / Sektor</Text>
                {tahun.map((t, i) => (
                  <Text key={t} style={[styles.cell, styles.cellNum, styles.bold, i === last && styles.cellLast]}>{t}</Text>
                ))}
              </View>
              {baris.map((b) => (
                <View key={b.nama} style={styles.tr}>
                  <Text style={[styles.cell, styles.cellFirst, styles.bold]}>{b.nama}</Text>
                  {b.nilai.map((n, i) => (
                    <Text key={i} style={[styles.cell, styles.cellNum, i === last && styles.cellLast]}>{format(n)}</Text>
                  ))}
                </View>
              ))}
              <View style={[styles.tr, styles.trHead]}>
                <Text style={[styles.cell, styles.cellFirst]}>{total.nama}</Text>
                {total.nilai.map((n, i) => (
                  <Text key={i} style={[styles.cell, styles.cellNum, i === last && styles.cellLast]}>{format(n)}</Text>
                ))}
              </View>
            </View>
          </ScrollView>

          <Text style={styles.catatan}>
            Sumber: BPS Kabupaten Gresik. {tahun.map((year, i) => status[i] ? year + ': ' + status[i] : '').filter(Boolean).join(' • ')}
          </Text>

          <Pressable style={styles.unduh} disabled={saving} onPress={unduh}>
            <Text style={styles.unduhText}>{saving ? 'Memproses CSV…' : 'Unduh CSV'}</Text>
          </Pressable>

          <View style={styles.aksiRow}>
            <Pressable style={styles.aksi} onPress={salinApi}>
              <Text style={styles.aksiText}>Salin JSON</Text>
            </Pressable>
            <Pressable style={styles.aksi} onPress={bagikan}>
              <Text style={styles.aksiText}>Bagikan Tabel</Text>
            </Pressable>
          </View>
        </View>
        </>}
      </>
    )}

    <View style={styles.support}>
      <View style={styles.supportIcon} />
      <View style={styles.supportText}>
        <Text style={styles.supportTitle}>Butuh Penjelasan Variabel?</Text>
        <Text style={styles.supportSub}>Konsultasi tabel & metadata dengan Statistisi BPS</Text>
      </View>
      <Pressable
        style={styles.supportBtn}
        onPress={() => navigation.navigate('KonsultasiPst', { draft: 'Saya ingin bertanya tentang tabel PDRB Kabupaten Gresik.' })}
      >
        <Text style={styles.supportBtnText}>Tanya PST</Text>
      </Pressable>
    </View>
  </ScrollView>

</View>

);
}

const styles = StyleSheet.create({
container: { flex: 1, backgroundColor: colors.background },
content: { paddingHorizontal: 24, paddingBottom: 32, gap: 16 },
block: { gap: 12 },
stepRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
stepLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
badge: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
badgeText: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.white },
stepTitle: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textDark },
stepInfo: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textDark },
stepInfoBlue: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.primaryBlue },
rumpunRow: { flexDirection: 'row', gap: 8 },
rumpun: { flex: 1, minHeight: 64, backgroundColor: colors.white, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
rumpunActive: { backgroundColor: colors.primaryBlue },
rumpunText: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark, textAlign: 'center' },
rumpunTextActive: { fontFamily: fonts.bold, color: colors.white },
indikator: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.primaryBlue, borderRadius: 12, padding: 16 },
indikatorText: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.black },
tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
tag: { backgroundColor: '#E5E8EC', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
tagActive: { backgroundColor: '#004AC6' },
tagText: { fontFamily: fonts.regular, fontSize: 11, color: '#181C1F' },
tagActiveText: { fontFamily: fonts.regular, fontSize: 11, color: colors.white },
cardRow: { flexDirection: 'row', gap: 10 },
mini: { flex: 1, backgroundColor: colors.white, borderWidth: 1, borderColor: GARIS, borderRadius: 12, padding: 12, gap: 4 },
miniLabel: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
miniValue: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: colors.black },
miniGreen: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.success },
miniNote: { fontFamily: fonts.regular, fontSize: sizes.caption, color: '#434655' },
section: { backgroundColor: colors.white, borderWidth: 1, borderColor: GARIS, borderRadius: 16, padding: 14, gap: 12 },
sectionTitle: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: '#181C1F' },
sectionSub: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
periode: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.chipInactive, borderRadius: 8, padding: 12 },
periodeLabel: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
periodeChip: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.primaryBlue, borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
periodeChipText: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.primaryBlue },
tableBox: { borderWidth: 1, borderColor: '#E5E8EC', borderRadius: 12 },
tr: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#EBEEF2' },
trHead: { backgroundColor: colors.chipInactive },
cell: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark, paddingVertical: 10, paddingHorizontal: 8 },
cellFirst: { width: 162, color: colors.black },
cellNum: { width: 102, textAlign: 'right' },
cellLast: { color: colors.primaryBlue, backgroundColor: colors.infoTint },
bold: { fontFamily: fonts.bold, color: colors.black },
catatan: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
unduh: { backgroundColor: colors.primaryBlue, borderRadius: 12, alignItems: 'center', paddingVertical: 12 },
unduhText: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.white },
aksiRow: { flexDirection: 'row', gap: 10 },
aksi: { flex: 1, backgroundColor: colors.chipInactive, borderRadius: 20, alignItems: 'center', paddingVertical: 11 },
aksiText: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.black },
kosong: { backgroundColor: colors.white, borderRadius: 12, padding: 16 },
kosongText: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textSecondary },
support: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: '#EBEEF2', borderRadius: 16, padding: 14 },
supportIcon: { width: 32, height: 32, borderRadius: 8, backgroundColor: colors.accent },
supportText: { flex: 1, gap: 2 },
supportTitle: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: '#181C1F' },
supportSub: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
supportBtn: { backgroundColor: colors.primaryBlue, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 7 },
supportBtnText: { fontFamily: fonts.bold, fontSize: sizes.caption, color: colors.white },
});
