import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { newsArchive, newsItems } from '../data/berita';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import useBpsQuery from '../hooks/useBpsQuery';
import { getBeritaBps } from '../services/beritaBps';

const icons = {
  author: [require('../../assets/berita/detail/author.svg'), 12, 12],
  camera: [require('../../assets/berita/detail/camera.svg'), 13.33, 14],
  summary: [require('../../assets/berita/detail/summary.svg'), 11.25, 11.25],
  check: [require('../../assets/berita/detail/check.svg'), 15, 19],
  quote: [require('../../assets/berita/detail/quote.svg'), 22.67, 16],
  back: [require('../../assets/berita/detail/back.svg'), 16, 16],
  share: [require('../../assets/berita/detail/share.svg'), 16.5, 18.33],
};

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function IconButton({ name, label, onPress }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.iconButton}>
      <Icon name={name} />
    </Pressable>
  );
}

async function openSource(url) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Tautan berita belum bisa dibuka', 'Periksa koneksi internet dan coba lagi.');
  }
}

async function shareNews(item) {
  try {
    await Share.share({
      message: item.url
        ? item.title + '\n' + item.url
        : item.title + '\nContoh berita dari prototipe GresStat.\nArsip resmi BPS Gresik: ' + newsArchive,
    });
  } catch {
    Alert.alert('Berita belum dapat dibagikan', 'Coba lagi dari halaman ini.');
  }
}

function NewsPhoto({ item }) {
  const isFeatured = item.id === 'diseminasi-se2026';
  return (
    <View style={styles.photoCard}>
      <View style={styles.photoFrame}>
        {isFeatured && (
          <Image source={require('../../assets/publikasi/brs/industri.png')} style={styles.backgroundPhoto} contentFit="cover" />
        )}
        <Image source={item.image} style={[styles.photo, isFeatured && styles.featuredPhoto]} contentFit="cover"
          accessibilityLabel={item.imageCaption} />
      </View>
      <View style={styles.photoCaption}>
        <Icon name="camera" />
        <Text style={[styles.caption, styles.fill]}>{item.imageCaption}</Text>
      </View>
    </View>
  );
}

export default function DetailBeritaScreen({ navigation, route }) {
  const focused = useIsFocused();
  const newsId = route.params?.newsId;
  const sample = newsItems.find((article) => article.id === newsId);
  const { items, status, message, retry } = useBpsQuery(getBeritaBps, newsId, Boolean(newsId && !sample));
  const item = sample ?? items?.[0];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {focused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <IconButton name="back" label="Kembali" onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Berita BPS Gresik</Text>
        {item && <IconButton name="share" label="Bagikan berita" onPress={() => shareNews(item)} />}
      </View>

      {item ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <Text style={styles.title}>{item.title}</Text>
          <View style={styles.meta}>
            <View style={styles.authorIcon}><Icon name="author" /></View>
            <View style={styles.fill}>
              <Text style={styles.smallBold}>{sample ? 'Contoh dari desain GresStat' : 'BPS Kabupaten Gresik'}</Text>
              <Text style={styles.caption}>{item.date} · {item.tag ?? item.category}</Text>
            </View>
          </View>

          {item.image && <NewsPhoto item={item} />}
          {item.imageUrl && (
            <View style={styles.photoCard}>
              <View style={styles.photoFrame}>
                <Image source={{ uri: item.imageUrl }} style={styles.photo} contentFit="cover" accessibilityLabel={'Foto berita: ' + item.title} />
              </View>
            </View>
          )}

          <View style={styles.highlight}>
            <View style={styles.line}>
              <View style={styles.summaryIcon}><Icon name="summary" /></View>
              <Text style={styles.section}>Intisari Berita</Text>
            </View>
            {!sample && <Text style={styles.article}>{item.summary}</Text>}
            {item.highlights?.map((point) => (
              <View key={point} style={styles.bullet}>
                <Icon name="check" />
                <Text style={[styles.body, styles.fill]}>{point}</Text>
              </View>
            ))}
          </View>

          {sample && (
            <>
              <Text style={styles.article}>{item.paragraphs[0]}</Text>
              <View style={[styles.highlight, styles.note]}>
                <Icon name="quote" />
                <View style={styles.fill}>
                  <Text style={styles.section}>{item.deadline ? 'Tenggat contoh di Figma' : 'Sumber berita'}</Text>
                  <Text style={styles.body}>
                    {item.deadline ?? 'Buka arsip BPS Gresik untuk melihat berita dan agenda yang dipublikasikan.'}
                  </Text>
                </View>
              </View>
              {item.paragraphs.slice(1).map((paragraph) => <Text key={paragraph} style={styles.article}>{paragraph}</Text>)}
            </>
          )}

          {!sample && item.paragraphs?.slice(1).map((paragraph, index) => (
            <Text key={index} style={styles.article}>{paragraph}</Text>
          ))}

          <Pressable accessibilityRole="button" onPress={() => openSource(item.url ?? newsArchive)} style={styles.archive}>
            <Text style={styles.archiveText}>{sample ? 'Buka Arsip Berita BPS' : 'Baca selengkapnya di BPS'}</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <View style={styles.content}>
          {newsId && status === 'loading' && (
            <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat berita" />
          )}
          {status === 'error' && (
            <>
              <Text style={styles.body}>{message}</Text>
              <Pressable accessibilityRole="button" onPress={retry} style={styles.archive}>
                <Text style={styles.archiveText}>Coba lagi</Text>
              </Pressable>
            </>
          )}
          {(!newsId || status === 'ready') && <Text style={styles.body}>Berita tidak ditemukan.</Text>}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, gap: 8 },
  iconButton: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { gap: 18, padding: 24, paddingBottom: 30 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  authorIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.infoTint, alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1 },
  smallBold: { fontFamily: fonts.bold, fontSize: 12, color: colors.black },
  caption: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: colors.textDark },
  photoCard: { borderRadius: 12, overflow: 'hidden', backgroundColor: colors.white },
  photoFrame: { width: '100%', aspectRatio: 392 / 176, overflow: 'hidden' },
  backgroundPhoto: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  photo: { width: '100%', height: '100%' },
  featuredPhoto: { width: '99%', height: '114.42%' },
  photoCaption: { padding: 8, flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  highlight: { borderRadius: 12, padding: 16, gap: 8, backgroundColor: 'rgba(249,115,22,0.1)' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryIcon: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  section: { fontFamily: fonts.bold, color: colors.black, fontSize: 20 },
  bullet: { flexDirection: 'row', alignItems: 'flex-start', gap: 5 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 20, color: colors.black },
  article: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: colors.black },
  note: { flexDirection: 'row', alignItems: 'flex-start' },
  archive: { padding: 12, borderRadius: 10, backgroundColor: colors.white, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  archiveText: { fontFamily: fonts.bold, color: colors.primaryBlue, fontSize: 16 },
});
