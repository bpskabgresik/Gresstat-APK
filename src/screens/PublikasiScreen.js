import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import { publicationPortal } from '../data/publikasi';
import usePublikasiBps from '../hooks/usePublikasiBps';
import PratinjauInfografis from '../components/PratinjauInfografis';
import { getInfografisBps } from '../services/infografisBps';
import useBpsQuery from '../hooks/useBpsQuery';
import { getBrsBps } from '../services/brsBps';

const icons = {
  notification: [require('../../assets/publikasi/notification.svg'), 24, 24],
  publication: [require('../../assets/publikasi/publication.svg'), 14.67, 10.67],
  brs: [require('../../assets/publikasi/brs.svg'), 13.33, 12],
  infographic: [require('../../assets/publikasi/infographic.svg'), 13.33, 14],
  calendar: [require('../../assets/publikasi/calendar.svg'), 12, 13.33],
  document: [require('../../assets/publikasi/document.svg'), 10.67, 13.33],
  featuredDownload: [require('../../assets/publikasi/download-featured.svg'), 12, 12],
  download: [require('../../assets/publikasi/download.svg'), 10.67, 10.67],
  share: [require('../../assets/publikasi/share.svg'), 13.5, 15],
  archive: [require('../../assets/publikasi/archive.svg'), 20, 20],
  search: [require('../../assets/data-strategis/search.svg'), 24, 24],
  microphone: [require('../../assets/data-strategis/microphone.svg'), 24, 24],
  filter: [require('../../assets/data-strategis/filter.svg'), 18, 16],
};

const categories = [
  ['publication', 'Publikasi'],
  ['brs', 'BRS'],
  ['infographic', 'Infografis'],
];

const subjects = [
  ['', 'Semua Subjek'],
  ['Kependudukan', 'Subjek Kependudukan'],
  ['Ekonomi', 'Subjek Ekonomi'],
  ['Sosial', 'Subjek Sosial'],
];

async function openBps(url) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Halaman BPS belum terbuka', 'Coba buka kembali saat tersedia koneksi internet.');
  }
}

async function shareInfographic(item) {
  try {
    await Share.share({ message: item.title + '\n' + item.url });
  } catch {
    Alert.alert('Belum dapat dibagikan', 'Coba lagi dari kartu infografis.');
  }
}

function Icon({ name, tintColor }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} tintColor={tintColor} contentFit="contain" />;
}

function Button({ label, onPress, icon, primary = false, fullWidth = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.button, primary && styles.primary, fullWidth && styles.fill]}
    >
      {icon && <Icon name={icon} />}
      <Text style={[styles.buttonText, primary && styles.textWhite]}>{label}</Text>
    </Pressable>
  );
}

function BookCard({ item, onDetails, featured = false }) {
  return (
    <View style={styles.card}>
      <View style={styles.bookRow}>
        <View style={[styles.coverFrame, featured && styles.featuredCover]}>
          {item.image
            ? <Image source={item.image} style={styles.coverImage} contentFit="cover" accessibilityLabel={'Sampul ' + item.title} />
            : <Icon name="publication" tintColor={colors.primaryBlue} />}
          {featured && <Text style={styles.popular}>Terbaru</Text>}
        </View>
        <View style={styles.bookText}>
          {featured && <Text style={styles.blueBold}>BPS KABUPATEN GRESIK</Text>}
          <Text style={styles.bookTitle}>{item.title}</Text>
          <Text style={styles.caption}>{featured ? 'Katalog: ' : 'No. Publikasi: '}{featured ? item.catalog : item.publicationNumber}</Text>
          <View style={styles.meta}>
            <View style={styles.iconRow}>
              <Icon name="calendar" />
              <Text style={styles.caption}>{item.date}</Text>
            </View>
            <View style={styles.iconRow}>
              <Icon name="document" />
              <Text style={styles.caption}>{item.size}</Text>
            </View>
          </View>
        </View>
      </View>
      <View style={[styles.cardActions, !featured && styles.alignRight]}>
        <Button label={featured ? 'Detail Buku' : 'Detail'} fullWidth={featured} onPress={() => onDetails(item.id)} />
        <Button
          label="PDF di BPS"
          icon={featured ? 'featuredDownload' : 'download'}
          primary
          fullWidth={featured}
          onPress={() => openBps(item.pdfUrl ?? item.url)}
        />
      </View>
    </View>
  );
}

function InfographicCard({ item, onDetails, compact = false }) {
  return (
    <View style={[styles.visualCard, compact && styles.visualCompact]}>
      <Pressable accessibilityRole="button" onPress={() => onDetails(item.id)}>
        <PratinjauInfografis url={item.imageUrl} title={item.title} style={styles.visual} />
        <Text style={styles.visualTag}>{item.tag}</Text>
      </Pressable>
      <View style={styles.visualBody}>
        <Pressable accessibilityRole="button" onPress={() => onDetails(item.id)}>
          <Text style={styles.bookTitle}>{item.title}</Text>
        </Pressable>
        <Text style={styles.caption}>Rilis {item.date}</Text>
        <View style={styles.between}>
          <Text style={styles.caption}>Periode {item.dataYear}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Bagikan tautan infografis" onPress={() => shareInfographic(item)} style={styles.share}>
            <Icon name="share" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const HALAMAN = 20;

export default function PublikasiScreen({ navigation, route }) {
  const isFocused = useIsFocused();
  const [section, setSection] = useState(route.params?.section ?? 'publication');
  const [batas, setBatas] = useState(HALAMAN);
  const sectionParam = route.params?.section;
  const [paramSebelumnya, setParamSebelumnya] = useState(sectionParam);

  function pilihSection(id) {
    setSection(id);
    setBatas(HALAMAN);
  }

  // Pintasan (mis. Infografis di Beranda) membuka bagian tertentu, juga saat layar sudah terbuka.
  if (sectionParam !== paramSebelumnya) {
    setParamSebelumnya(sectionParam);
    if (sectionParam) pilihSection(sectionParam);
  }
  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('');
  const [showSubjects, setShowSubjects] = useState(true);
  const term = query.trim().toLowerCase();

  function matches(item) {
    const searchable = [item.title, item.catalog, item.publicationNumber, item.dataYear, ...item.subjects].join(' ').toLowerCase();
    return (!subject || item.subjects.includes(subject)) && searchable.includes(term);
  }

  const { books = [], status, message, retry } = usePublikasiBps();
  const visibleBooks = books.filter(matches);
  const featured = visibleBooks.find((item) => item.id === books[0]?.id);
  const otherBooks = visibleBooks.filter((item) => item.id !== featured?.id);
  const { items: infographics = [], status: infoStatus, message: infoMessage, retry: reloadInfo } =
    useBpsQuery(getInfografisBps, undefined, section !== 'brs');
  const visibleInfographics = infographics.filter(matches);
  const { items: releases = [], status: brsStatus, message: brsMessage, retry: reloadBrs } =
    useBpsQuery(getBrsBps, undefined, section === 'brs');
  const visibleReleases = releases.filter(matches);
  const isEmpty = section === 'publication'
    ? status === 'ready' && visibleBooks.length === 0
    : section === 'infographic' ? infoStatus === 'ready' && visibleInfographics.length === 0 : brsStatus === 'ready' && visibleReleases.length === 0;

  function openBookDetails(bookId) {
    navigation.navigate('DetailPublikasi', { bookId });
  }

  function openInfographic(infographicId) {
    navigation.navigate('DetailInfografis', { infographicId });
  }

  function openGallery() {
    setQuery('');
    setSubject('');
    pilihSection('infographic');
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {isFocused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Image
          source={require('../../assets/publikasi/logo.svg')}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="GresStat"
        />
        <Pressable accessibilityRole="button" accessibilityLabel="Notifikasi" style={styles.iconButton}
          onPress={() => Alert.alert('Notifikasi', 'Layar notifikasi belum tersedia pada tahap ini.')}>
          <Icon name="notification" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.segmented}>
          {categories.map(([id, label]) => (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: section === id }}
              style={[styles.segment, section === id && styles.primary]}
              onPress={() => pilihSection(id)}
            >
              <Icon name={id} tintColor={section === id ? colors.white : colors.textDark} />
              <Text style={[styles.buttonText, section === id && styles.textWhite]}>{label}</Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.searchGroup}>
          <View style={styles.searchBar}>
            <Icon name="search" />
            <TextInput
              style={styles.input}
              placeholder="Cari judul, nomor katalog ..."
              placeholderTextColor={colors.textDark}
              accessibilityLabel="Cari judul atau nomor katalog"
              value={query}
              onChangeText={setQuery}
              returnKeyType="search"
            />
            <Pressable accessibilityRole="button" accessibilityLabel="Pencarian suara" style={styles.iconButton}
              onPress={() => Alert.alert('Pencarian suara', 'Ketik judul atau nomor katalog di kolom pencarian.')}>
              <Icon name="microphone" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Filter subjek"
              accessibilityState={{ expanded: showSubjects }} style={styles.iconButton}
              onPress={() => setShowSubjects((visible) => !visible)}>
              <Icon name="filter" />
            </Pressable>
          </View>

          {showSubjects && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.subjects}>
              {subjects.map(([id, label]) => (
                <Pressable key={id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: subject === id }}
                  style={[styles.subject, subject === id && styles.primary]}
                  onPress={() => setSubject(id)}>
                  <Text style={[styles.caption, subject === id && styles.textWhite]}>{label}</Text>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>

        {section === 'publication' && status === 'loading' && (
          <View style={styles.card}><ActivityIndicator color={colors.primaryBlue} /><Text style={styles.body}>Memuat publikasi…</Text></View>
        )}

        {section === 'publication' && status === 'error' && (
          <View style={styles.card}>
            <Text style={styles.bookTitle}>Publikasi belum bisa dimuat</Text>
            <Text style={styles.body}>{message}</Text>
            <Button label="Coba lagi" onPress={retry} />
          </View>
        )}

        {isEmpty && (
          <View style={styles.card}>
            <Text style={styles.bookTitle}>
              {section === 'publication' && books.length === 0 ? 'Belum ada publikasi' : 'Tidak ada hasil'}
            </Text>
            <Button
              label={section === 'publication' && books.length === 0 ? 'Muat ulang' : 'Hapus pencarian dan filter'}
              onPress={section === 'publication' && books.length === 0 ? retry : () => { setQuery(''); setSubject(''); }}
            />
          </View>
        )}

        {section === 'publication' && status === 'ready' && !isEmpty && (
          <>
            <View style={styles.heading}>
              <Text style={styles.title}>Publikasi Statistik Resmi</Text>
              <Text style={styles.body}>Buku dan laporan berkala BPS Kabupaten Gresik.</Text>
              <Button label="Muat ulang katalog" onPress={retry} />
            </View>
            {featured && <BookCard item={featured} featured onDetails={openBookDetails} />}
            {otherBooks.length > 0 && (
              <>
                <View style={styles.between}>
                  <Text style={styles.listHeading}>TERBITAN LAINNYA</Text>
                  <Text style={styles.caption}>{otherBooks.length} dokumen</Text>
                </View>
                {otherBooks.slice(0, batas).map((item) => <BookCard key={item.id} item={item} onDetails={openBookDetails} />)}
                {otherBooks.length > batas && <Button label={'Tampilkan ' + Math.min(HALAMAN, otherBooks.length - batas) + ' publikasi lagi'} onPress={() => setBatas((n) => n + HALAMAN)} />}
              </>
            )}
          </>
        )}

        {section === 'brs' && brsStatus === 'loading' && (
          <View style={styles.card}>
            <ActivityIndicator color={colors.primaryBlue} />
            <Text style={styles.body}>Memuat rilis BRS…</Text>
          </View>
        )}

        {section === 'brs' && brsStatus === 'error' && (
          <View style={styles.card}>
            <Text style={styles.bookTitle}>Rilis BRS belum bisa dimuat</Text>
            <Text style={styles.body}>{brsMessage}</Text>
            <Button label="Coba lagi" onPress={reloadBrs} />
          </View>
        )}

        {section === 'brs' && brsStatus === 'ready' && (
          <>
            <Text style={styles.title}>Berita Resmi Statistik</Text>
            <Button label="Muat ulang BRS" onPress={reloadBrs} />
            {visibleReleases.slice(0, batas).map((item) => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.blueBold}>{item.subject}</Text>
                <Text style={styles.bookTitle}>{item.title}</Text>
                <View style={styles.meta}>
                  <View style={styles.iconRow}>
                    <Icon name="calendar" />
                    <Text style={styles.caption}>Rilis {item.date}</Text>
                  </View>
                  {item.size && (
                    <View style={styles.iconRow}>
                      <Icon name="document" />
                      <Text style={styles.caption}>{item.size}</Text>
                    </View>
                  )}
                </View>
                <View style={[styles.cardActions, styles.alignRight]}>
                  <Button label="Detail" onPress={() => navigation.navigate('DetailBrs', { releaseId: item.id })} />
                  {item.source === 'api' && (
                    <Button label="PDF di BPS" icon="download" primary onPress={() => openBps(item.url)} />
                  )}
                </View>
              </View>
            ))}
            {visibleReleases.length > batas && <Button label={'Tampilkan ' + Math.min(HALAMAN, visibleReleases.length - batas) + ' BRS lagi'} onPress={() => setBatas((n) => n + HALAMAN)} />}
          </>
        )}

        {section === 'publication' && !query.trim() && !subject && infographics.length > 0 && (
          <>
            <View style={styles.between}>
              <View style={styles.fill}>
                <Text style={styles.title}>Galeri Infografis BPS</Text>
                <Text style={styles.body}>Ringkasan visual data sektoral BPS Gresik</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={openGallery}>
                <Text style={styles.blueBold}>Lihat Semua</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.gallery}>
              {infographics.slice(0, 10).map((item) => <InfographicCard key={item.id} item={item} onDetails={openInfographic} compact />)}
            </ScrollView>
          </>
        )}

        {section === 'infographic' && infoStatus === 'loading' && (
          <View style={styles.card}>
            <ActivityIndicator color={colors.primaryBlue} />
            <Text style={styles.body}>Memuat infografis…</Text>
          </View>
        )}

        {section === 'infographic' && infoStatus === 'error' && (
          <View style={styles.card}>
            <Text style={styles.bookTitle}>Infografis belum bisa dimuat</Text>
            <Text style={styles.body}>{infoMessage}</Text>
            <Button label="Coba lagi" onPress={reloadInfo} />
          </View>
        )}

        {section === 'infographic' && infoStatus === 'ready' && (
          <>
            <View style={styles.heading}>
              <Text style={styles.title}>Galeri Infografis BPS</Text>
              <Button label="Muat ulang infografis" onPress={reloadInfo} />
            </View>
            {visibleInfographics.slice(0, batas).map((item) => <InfographicCard key={item.id} item={item} onDetails={openInfographic} />)}
            {visibleInfographics.length > batas && <Button label={'Tampilkan ' + Math.min(HALAMAN, visibleInfographics.length - batas) + ' infografis lagi'} onPress={() => setBatas((n) => n + HALAMAN)} />}
          </>
        )}

        {section === 'publication' && (
          <View style={styles.archive}>
            <View style={styles.archiveIcon}><Icon name="archive" /></View>
            <View style={styles.fill}>
              <Text style={styles.bookTitle}>Perlu Publikasi Edisi Lampau?</Text>
              <Text style={styles.caption}>Cari berdasarkan tahun di portal BPS Gresik.</Text>
            </View>
            <Button label="Arsip" primary onPress={() => openBps(publicationPortal)} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 12 },
  logo: { width: 88, height: 39 },
  iconButton: { width: 36, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 32, gap: 16 },
  segmented: { flexDirection: 'row', gap: 4, padding: 4, borderRadius: 20, backgroundColor: colors.chipInactive },
  segment: { flex: 1, minHeight: 44, flexDirection: 'row', gap: 4, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  searchGroup: { gap: 8, marginTop: 8 },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 15, paddingRight: 9, minHeight: 54, borderRadius: 27, backgroundColor: colors.chipInactive },
  input: { flex: 1, minWidth: 0, paddingHorizontal: 8, paddingVertical: 10, fontFamily: fonts.regular, color: colors.black, fontSize: 16 },
  subjects: { gap: 8 },
  subject: { borderRadius: 20, paddingHorizontal: 15, paddingVertical: 11, backgroundColor: colors.chipInactive },
  heading: { gap: 5 },
  title: { fontFamily: fonts.bold, fontSize: 23, color: colors.black },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.textDark },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  blueBold: { fontFamily: fonts.bold, fontSize: 12, color: colors.primaryBlue },
  listHeading: { fontFamily: fonts.bold, fontSize: 14, color: colors.textDark },
  card: { backgroundColor: colors.white, borderRadius: 14, padding: 14, gap: 12 },
  bookRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  coverFrame: { alignItems: 'center', justifyContent: 'center', width: 64, height: 82, borderRadius: 6, overflow: 'hidden', backgroundColor: colors.background },
  featuredCover: { width: 94, height: 126 },
  coverImage: { width: '100%', height: '100%' },
  popular: { position: 'absolute', left: 5, top: 5, backgroundColor: colors.accent, color: colors.white, fontFamily: fonts.bold, fontSize: 11, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 4 },
  bookText: { flex: 1, gap: 4 },
  bookTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardActions: { flexDirection: 'row', gap: 6 },
  alignRight: { justifyContent: 'flex-end' },
  button: { minHeight: 36, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 5, backgroundColor: colors.chipInactive },
  buttonText: { fontFamily: fonts.bold, fontSize: 12, color: colors.black, textAlign: 'center' },
  primary: { backgroundColor: colors.primaryBlue },
  textWhite: { color: colors.white },
  fill: { flex: 1 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  gallery: { gap: 12 },
  visualCard: { borderRadius: 14, overflow: 'hidden', backgroundColor: colors.white },
  visualCompact: { width: 234 },
  visual: { width: '100%', height: 146 },
  visualTag: { position: 'absolute', right: 8, top: 8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5, backgroundColor: colors.primaryBlue, color: colors.white, fontFamily: fonts.bold, fontSize: 10 },
  visualBody: { padding: 12, gap: 6 },
  share: { width: 36, minHeight: 36, borderRadius: 18, backgroundColor: colors.chipInactive, alignItems: 'center', justifyContent: 'center' },
  archive: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.chipInactive, borderRadius: 14, padding: 14 },
  archiveIcon: { width: 36, height: 36, borderRadius: 8, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
});
