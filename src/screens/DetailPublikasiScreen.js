import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { books } from '../data/publikasi';
import usePublikasiBps from '../hooks/usePublikasiBps';
import { isIdPublikasi, isNomorPublikasi } from '../services/publikasiBps';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const icons = {
  year: [require('../../assets/publikasi/detail/year.svg'), 11.92, 8.67],
  file: [require('../../assets/publikasi/detail/file.svg'), 16.67, 16.67],
  account: [require('../../assets/publikasi/detail/account.svg'), 16.67, 16.67],
  shield: [require('../../assets/publikasi/detail/shield.svg'), 13.33, 16.67],
  download: [require('../../assets/publikasi/detail/download.svg'), 14.67, 14.67],
  population: [require('../../assets/publikasi/detail/population.svg'), 20, 10],
  growth: [require('../../assets/publikasi/detail/growth.svg'), 16.67, 10],
  geography: [require('../../assets/publikasi/detail/geography.svg'), 16.67, 16.67],
  chapterDownload: [require('../../assets/publikasi/detail/chapter-download.svg'), 13.33, 13.33],
  government: [require('../../assets/publikasi/detail/government.svg'), 16.67, 16.67],
  employment: [require('../../assets/publikasi/detail/employment.svg'), 16.67, 16.67],
  quote: [require('../../assets/publikasi/detail/quote.svg'), 14.17, 10],
  copy: [require('../../assets/publikasi/detail/copy.svg'), 11.33, 13.33],
  back: [require('../../assets/publikasi/detail/back.svg'), 16, 16],
  headerDownload: [require('../../assets/publikasi/detail/header-download.svg'), 14.67, 14.67],
  share: [require('../../assets/publikasi/detail/share.svg'), 16.5, 18.33],
};

const chapters = [
  { number: '01', icon: 'geography', title: 'Geografi dan Iklim', description: 'Batas wilayah, topografi, curah hujan, dan suhu.' },
  { number: '02', icon: 'government', title: 'Pemerintahan', description: 'Kecamatan, desa, kelurahan, dan pegawai negeri sipil.' },
  { number: '03', icon: 'employment', title: 'Kependudukan dan Ketenagakerjaan', description: 'Penduduk, partisipasi angkatan kerja, dan ketenagakerjaan.' },
];

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function IconButton({ name, label, onPress, style }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[styles.iconButton, style]}>
      <Icon name={name} />
    </Pressable>
  );
}

function Metadata({ book }) {
  const fields = [
    ['No. ISSN / ISBN', book.issn],
    ['Nomor Publikasi', book.publicationNumber],
    ['Katalog BPS', book.catalog],
    ['Tanggal Rilis', book.date],
    ['Frekuensi Terbit', book.issn ? 'Tahunan' : null],
    ['Bahasa', book.language],
  ];

  return (
    <View style={styles.metadata}>
      {fields.filter(([, value]) => Boolean(value)).map(([label, value]) => (
        <View key={label} style={styles.field}>
          <Text style={styles.caption}>{label}</Text>
          <Text style={styles.smallBold}>{value}</Text>
        </View>
      ))}
    </View>
  );
}

function Stat({ icon, label, value }) {
  return (
    <View style={styles.stat}>
      <Icon name={icon} />
      <Text style={[styles.caption, styles.center]}>{label}</Text>
      <Text style={[styles.smallBold, styles.center]}>{value}</Text>
    </View>
  );
}

export default function DetailPublikasiScreen({ navigation, route }) {
  const isFocused = useIsFocused();
  const [copied, setCopied] = useState(false);
  const bookId = route.params?.bookId;
  // ID dari WebAPI (24 heksadesimal) atau nomor publikasi lama; selain itu data contoh lokal.
  const isRemote = isIdPublikasi(bookId) || isNomorPublikasi(bookId);
  const { books: remoteBooks, status, message, retry } = usePublikasiBps(bookId, isRemote);
  const book = isRemote ? remoteBooks?.[0] : books.find((item) => item.id === bookId);

  if (!book) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <IconButton name="back" label="Kembali" onPress={() => navigation.goBack()} />
          <Text style={styles.headerTitle}>Detail Publikasi</Text>
        </View>
        <View style={styles.content}>
          {isRemote && status === 'loading' ? (
            <ActivityIndicator color={colors.primaryBlue} />
          ) : (
            <Text style={styles.body}>{message ?? 'Publikasi tidak ditemukan.'}</Text>
          )}
          {isRemote && status === 'error' && (
            <Pressable accessibilityRole="button" onPress={retry} style={styles.copy}>
              <Text style={styles.blueCaption}>Coba lagi</Text>
            </Pressable>
          )}
        </View>
      </SafeAreaView>
    );
  }

  const isFeatured = book.id === 'gresik-dalam-angka';
  const citationLead = 'Badan Pusat Statistik Kabupaten Gresik. (' + book.year + '). ';
  const citation = citationLead + book.title + '. ' + book.url;

  async function openPdfPage() {
    try {
      await Linking.openURL(book.pdfUrl ?? book.url);
    } catch {
      Alert.alert('Halaman BPS belum terbuka', 'Periksa koneksi internet dan coba lagi.');
    }
  }

  async function sharePublication() {
    try {
      await Share.share({ message: book.title + '\n' + book.url });
    } catch {
      Alert.alert('Tautan belum dapat dibagikan', 'Coba lagi dari layar detail.');
    }
  }

  async function copyCitation() {
    try {
      const didCopy = await Clipboard.setStringAsync(citation);
      setCopied(didCopy);
      if (!didCopy) {
        Alert.alert('Sitasi belum tersalin');
      }
    } catch {
      setCopied(false);
      Alert.alert('Sitasi belum tersalin');
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {isFocused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <IconButton name="back" label="Kembali" onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Detail Publikasi</Text>
        <IconButton name="headerDownload" label="Buka halaman PDF di BPS" onPress={openPdfPage} />
        <IconButton name="share" label="Bagikan tautan publikasi" onPress={sharePublication} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          {book.image && <View style={styles.coverFrame}>
            <Image source={book.image} style={styles.cover} contentFit="cover" accessibilityLabel={'Sampul ' + book.title} />
            <View style={styles.yearBadge}>
              <Icon name="year" />
              <Text style={styles.whiteCaption}>{book.year}</Text>
            </View>
          </View>}

          <View style={styles.tags}>
            {book.language && <Text style={styles.tag}>{book.language}</Text>}
            <Text style={styles.tag}>Publikasi Resmi BPS</Text>
            <Text style={[styles.tag, styles.neutralTag]}>PDF Elektronik</Text>
          </View>

          <Text style={styles.title}>{book.title}</Text>
          {book.subtitle && <Text style={styles.subtitle}>{book.subtitle}</Text>}
          <Metadata book={book} />
        </View>

        <View style={styles.statRow}>
          <Stat icon="file" label="Ukuran Berkas" value={book.size} />
          <Stat icon="account" label="Penerbit" value="BPS Gresik" />
          <Stat icon="shield" label="Sumber" value="Portal BPS" />
        </View>

        <Pressable accessibilityRole="button" onPress={openPdfPage} style={styles.openPdf}>
          <Icon name="download" />
          <View>
            <Text style={styles.pdfTitle}>Buka PDF di BPS</Text>
            <Text style={styles.whiteCaption}>Unduh melalui portal BPS · {book.size}</Text>
          </View>
        </Pressable>

        <View style={styles.between}>
          <Text style={styles.sectionTitle}>Abstraksi & Ringkasan</Text>
          <Text style={styles.blueCaption}>Ringkasan Eksekutif</Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.blueTitle}>{book.title}</Text>
          <Text style={styles.body}>{book.summary}</Text>
          {isFeatured && (
            <View style={styles.statRow}>
              <View style={styles.topic}>
                <Icon name="population" />
                <Text style={styles.smallBold}>Kependudukan</Text>
              </View>
              <View style={styles.topic}>
                <Icon name="growth" />
                <Text style={styles.smallBold}>Perekonomian</Text>
              </View>
            </View>
          )}
        </View>

        {isFeatured && (
          <View style={styles.chapterSection}>
            <View style={styles.between}>
              <Text style={styles.sectionTitle}>Topik dalam Publikasi</Text>
              <Text style={styles.caption}>3 topik</Text>
            </View>
            {chapters.map((chapter) => (
              <View key={chapter.number} style={[styles.card, styles.chapter]}>
                <View style={styles.chapterIcon}><Icon name={chapter.icon} /></View>
                <View style={styles.chapterText}>
                  <Text style={styles.blueCaption}>BAB {chapter.number}</Text>
                  <Text style={styles.smallBold}>{chapter.title}</Text>
                  <Text style={styles.caption}>{chapter.description}</Text>
                </View>
                <IconButton
                  name="chapterDownload"
                  label={'Buka dokumen lengkap untuk ' + chapter.title}
                  style={styles.chapterIcon}
                  onPress={openPdfPage}
                />
              </View>
            ))}
            <Text style={styles.caption}>Akses topik tersebut melalui dokumen lengkap di portal BPS.</Text>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.between}>
            <View style={styles.citationHeading}>
              <Icon name="quote" />
              <Text style={styles.smallBold}>Sitasi Publikasi (APA 7)</Text>
            </View>
            <Pressable accessibilityRole="button" onPress={copyCitation} style={styles.copy}>
              <Icon name="copy" />
              <Text style={styles.blueCaption}>{copied ? 'Tersalin' : 'Salin'}</Text>
            </Pressable>
          </View>
          <Text selectable style={styles.citation}>
            {citationLead}<Text style={styles.italic}>{book.title}</Text>. {book.url}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, gap: 2 },
  headerTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  iconButton: { width: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 28, gap: 15 },
  card: { backgroundColor: colors.white, borderRadius: 12, padding: 16, gap: 8 },
  coverFrame: { alignSelf: 'center', borderRadius: 8, overflow: 'hidden', width: 144, height: 204, backgroundColor: colors.background },
  cover: { width: '100%', height: '100%' },
  yearBadge: { position: 'absolute', left: 8, top: 8, backgroundColor: colors.primaryBlue, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 4 },
  whiteCaption: { fontFamily: fonts.regular, fontSize: 12, color: colors.white },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  tag: { backgroundColor: colors.infoTint, color: colors.primaryBlue, borderRadius: 20, paddingVertical: 4, paddingHorizontal: 7, fontFamily: fonts.bold, fontSize: 12 },
  neutralTag: { backgroundColor: colors.chipInactive, color: colors.textDark },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  subtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark, fontStyle: 'italic' },
  metadata: { backgroundColor: colors.chipInactive, borderRadius: 8, flexDirection: 'row', flexWrap: 'wrap', rowGap: 8, padding: 10, marginTop: 4 },
  field: { width: '50%', paddingRight: 4 },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  smallBold: { fontFamily: fonts.bold, fontSize: 14, color: colors.black },
  blueCaption: { fontFamily: fonts.bold, fontSize: 12, color: colors.primaryBlue },
  blueTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.primaryBlue },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 21, color: colors.textDark },
  statRow: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, backgroundColor: colors.white, borderRadius: 8, padding: 8, gap: 4, alignItems: 'center' },
  center: { textAlign: 'center' },
  openPdf: { minHeight: 58, backgroundColor: colors.primaryBlue, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 8 },
  pdfTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.black, flexShrink: 1 },
  topic: { flex: 1, backgroundColor: colors.background, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 8, gap: 5 },
  chapterSection: { gap: 8 },
  chapter: { flexDirection: 'row', alignItems: 'center', padding: 10 },
  chapterIcon: { width: 36, minHeight: 36, backgroundColor: colors.infoTint, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  chapterText: { flex: 1, gap: 2 },
  citationHeading: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  copy: { flexDirection: 'row', gap: 4, alignItems: 'center', backgroundColor: colors.background, borderRadius: 6, padding: 6 },
  citation: { fontFamily: fonts.regular, fontSize: 12, color: colors.black, backgroundColor: colors.background, borderRadius: 8, padding: 8 },
  italic: { fontStyle: 'italic' },
});
