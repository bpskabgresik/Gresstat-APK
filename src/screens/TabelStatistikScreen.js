import { useState } from 'react';
import { View, Text, ScrollView, Pressable, Modal, Share, Alert, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useNavigation } from '@react-navigation/native';
import ScreenHeader from '../components/ScreenHeader';
import { baris, total, tahun, rumpun } from '../data/tabelPDRB';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

const GARIS = '#C3C6D7';
const NAMA_BERKAS = 'PDRB_ADHK_Gresik_2022-2024.xlsx';

export default function TabelStatistikScreen() {
const navigation = useNavigation();
const [pilih, setPilih] = useState(0);
const [sukses, setSukses] = useState(false);

const bagikan = () => {
Share.share({
message: 'PDRB ADHK Kab. Gresik 2024: Rp ' + total.nilai[2] + ' miliar (sumber: BPS Kabupaten Gresik).',
});
};

const salinApi = () => {
Alert.alert('Segera hadir', 'Fitur ini aktif setelah koneksi API BPS dipasang.');
};

return (
<View style={styles.container}>
<StatusBar style="dark" />
<ScreenHeader
title="Data Tabel Statistik"
subtitle="Layanan Resmi BPS Gresik"
onBack={() => navigation.goBack()}
/>

  <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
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
            <Text style={styles.indikatorText}>PDRB Menurut Lapangan Usaha (Konstan & Berlaku)</Text>
          </View>
          <View style={styles.tagRow}>
            <View style={[styles.tag, styles.tagActive]}><Text style={styles.tagActiveText}>Deret Berkala 17 sektor</Text></View>
            <View style={styles.tag}><Text style={styles.tagText}>Tahun Dasar 2010</Text></View>
            <View style={styles.tag}><Text style={styles.tagText}>Satuan Miliar Rp</Text></View>
          </View>
        </View>

        <View style={styles.cardRow}>
          <View style={styles.mini}>
            <Text style={styles.miniLabel}>Total PDRB ADHK (2023)</Text>
            <Text style={styles.miniValue}>Rp 54.810,5 M</Text>
            <Text style={styles.miniGreen}>+5,12% YoY</Text>
          </View>
          <View style={styles.mini}>
            <Text style={styles.miniLabel}>Kontributor Terbesar</Text>
            <Text style={[styles.miniValue, { color: colors.primaryBlue }]}>Industri Olah</Text>
            <Text style={styles.miniNote}>Pangsa 53,1% PDRB</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>PDRB ADHK Menurut Lapangan Usaha Kab. Gresik</Text>
          <Text style={styles.sectionSub}>Harga Konstan 2010 • Nilai dalam Miliar Rupiah</Text>

          <View style={styles.periode}>
            <Text style={styles.periodeLabel}>Periode:</Text>
            <View style={styles.periodeChip}><Text style={styles.periodeChipText}>2022 - 2024</Text></View>
            <Text style={styles.periodeLabel}>Tahunan</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tableBox}>
            <View>
              <View style={[styles.tr, styles.trHead]}>
                <Text style={[styles.cell, styles.cellFirst, styles.bold]}>Lapangan Usaha / Sektor</Text>
                {tahun.map((t, i) => (
                  <Text key={t} style={[styles.cell, styles.cellNum, styles.bold, i === 2 && styles.cellLast]}>{t}</Text>
                ))}
              </View>
              {baris.map((b) => (
                <View key={b.nama} style={styles.tr}>
                  <Text style={[styles.cell, styles.cellFirst, styles.bold]}>{b.nama}</Text>
                  {b.nilai.map((n, i) => (
                    <Text key={i} style={[styles.cell, styles.cellNum, i === 2 && styles.cellLast]}>{n}</Text>
                  ))}
                </View>
              ))}
              <View style={[styles.tr, styles.trHead]}>
                <Text style={[styles.cell, styles.cellFirst]}>{total.nama}</Text>
                {total.nilai.map((n, i) => (
                  <Text key={i} style={[styles.cell, styles.cellNum, i === 2 && styles.cellLast]}>{n}</Text>
                ))}
              </View>
            </View>
          </ScrollView>

          <Text style={styles.catatan}>
            Angka sementara rilis Triwulan III BPS Gresik. Seri lengkap 17 sektor tersedia di unduhan.
          </Text>

          <Pressable style={styles.unduh} onPress={() => setSukses(true)}>
            <Text style={styles.unduhText}>Unduh Data (.xlsx / .csv)</Text>
          </Pressable>

          <View style={styles.aksiRow}>
            <Pressable style={styles.aksi} onPress={salinApi}>
              <Text style={styles.aksiText}>Salin API / JSON</Text>
            </Pressable>
            <Pressable style={styles.aksi} onPress={bagikan}>
              <Text style={styles.aksiText}>Bagikan Tabel</Text>
            </Pressable>
          </View>
        </View>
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

  <Modal visible={sukses} transparent animationType="slide" onRequestClose={() => setSukses(false)}>
    <View style={styles.overlay}>
      <View style={styles.sheet}>
        <View style={styles.centang}><Text style={styles.centangText}>✓</Text></View>
        <Text style={styles.sheetTitle}>Unduh Berhasil</Text>
        <Text style={styles.sheetSub}>File telah tersimpan di perangkat Anda</Text>

        <View style={styles.fileCard}>
          <View style={styles.fileIcon}><Text style={styles.fileIconText}>XLS</Text></View>
          <View style={styles.fileInfo}>
            <Text style={styles.fileName} numberOfLines={1}>{NAMA_BERKAS}</Text>
            <Text style={styles.fileMeta}>Data contoh • sumber BPS Kabupaten Gresik</Text>
          </View>
        </View>

        <Pressable style={styles.bukaBtn}>
          <Text style={styles.bukaText}>Buka File</Text>
        </Pressable>
        <Pressable style={styles.tutupBtn} onPress={() => setSukses(false)}>
          <Text style={styles.tutupText}>Tutup</Text>
        </Pressable>
      </View>
    </View>
  </Modal>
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
cellNum: { width: 78, textAlign: 'right' },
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
overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
sheet: { backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, alignItems: 'center', gap: 12 },
centang: { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
centangText: { fontFamily: fonts.bold, fontSize: 28, color: colors.white },
sheetTitle: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
sheetSub: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
fileCard: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.background, borderRadius: 12, padding: 16, marginTop: 4 },
fileIcon: { width: 44, height: 44, borderRadius: 8, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center' },
fileIconText: { fontFamily: fonts.bold, fontSize: sizes.caption, color: colors.white },
fileInfo: { flex: 1, gap: 2 },
fileName: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.black },
fileMeta: { fontFamily: fonts.regular, fontSize: sizes.caption, color: colors.textDark },
bukaBtn: { width: '100%', backgroundColor: colors.primaryBlue, borderRadius: 8, alignItems: 'center', paddingVertical: 14 },
bukaText: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: colors.white },
tutupBtn: { width: '100%', alignItems: 'center', paddingVertical: 10 },
tutupText: { fontFamily: fonts.bold, fontSize: sizes.bodyLarge, color: colors.textDark },
});
