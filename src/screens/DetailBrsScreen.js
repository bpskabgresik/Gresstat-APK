import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { brsPortal } from '../data/brs';
import useBpsQuery from '../hooks/useBpsQuery';
import { compareBrs, findBrsRelease, formatBrsNumber, getBrsBps } from '../services/brsBps';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const icons = {
  verified: [require('../../assets/publikasi/brs/verified.svg'), 14.67, 14],
  calendar: [require('../../assets/publikasi/brs/calendar.svg'), 12, 13.33],
  money: [require('../../assets/publikasi/brs/money.svg'), 25.67, 18.67],
  growth: [require('../../assets/publikasi/brs/growth.svg'), 16.67, 10],
  industry: [require('../../assets/publikasi/brs/industry.svg'), 16.67, 16.67],
  table: [require('../../assets/publikasi/brs/table.svg'), 18, 18],
  document: [require('../../assets/publikasi/brs/document.svg'), 14.67, 18.33],
  external: [require('../../assets/publikasi/brs/external.svg'), 13.5, 13.5],
  quote: [require('../../assets/publikasi/brs/quote.svg'), 12.75, 9],
  back: [require('../../assets/publikasi/brs/back.svg'), 16, 16],
};

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} contentFit="contain" style={{ width, height }} />;
}

function Action({ icon, title, onPress, wide = false }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[styles.action, wide && styles.primary]}>
      <Icon name={icon} />
      <Text style={[styles.buttonLabel, wide && styles.white]}>{title}</Text>
    </Pressable>
  );
}

function Comparison({ rows, currentYear, previousYear }) {
  return (
    <View style={styles.card}>
      <View style={styles.between}>
        <View>
          <Text style={styles.section}>{previousYear ? 'Perbandingan Statistik' : 'Statistik Rilis'}</Text>
          <Text style={styles.caption}>Kabupaten Gresik · tahunan</Text>
        </View>
        <Icon name="table" />
      </View>
      <View>
        <View style={[styles.tableRow, styles.shaded]}>
          <Text style={[styles.indicator, styles.smallBold]}>Indikator</Text>
          {previousYear && <Text style={[styles.number, styles.smallBold]}>{previousYear}</Text>}
          <Text style={[styles.number, styles.blueBold]}>{currentYear}</Text>
        </View>
        {rows.map((row, index) => (
          <View key={row.label} style={[styles.tableRow, index % 2 === 1 && styles.shaded]}>
            <View style={styles.indicator}>
              <Text style={styles.smallBold}>{row.label}</Text>
              <Text style={styles.caption}>{row.unit}</Text>
            </View>
            {previousYear && <Text style={[styles.caption, styles.number]}>{row.previous}</Text>}
            <Text style={[styles.blueBold, styles.number]}>{row.current}</Text>
          </View>
        ))}
      </View>
      {previousYear && <Text style={styles.caption}>Angka mengikuti rilis BPS masing-masing tahun.</Text>}
    </View>
  );
}

async function openBps(url) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Halaman BPS belum terbuka', 'Periksa koneksi internet dan coba lagi.');
  }
}

async function copyCitation(release) {
  try {
    const copied = await Clipboard.setStringAsync(
      'Badan Pusat Statistik Kabupaten Gresik. (' + release.year + '). ' + release.title + '. ' + release.url,
    );
    Alert.alert(copied ? 'Sitasi tersalin' : 'Sitasi belum tersalin');
  } catch {
    Alert.alert('Sitasi belum tersalin');
  }
}

export default function DetailBrsScreen({ navigation, route }) {
  const isFocused = useIsFocused();
  const { items: releases = [], status, message, retry } = useBpsQuery(getBrsBps);
  const release = findBrsRelease(releases, route.params?.releaseId);
  const comparison = release ? compareBrs(release, releases) : null;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {isFocused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Kembali"
          style={styles.back} onPress={() => navigation.goBack()}>
          <Icon name="back" />
        </Pressable>
        <Text style={styles.section}>Berita Resmi Statistik</Text>
      </View>

      {release ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.between}>
            <View style={styles.line}>
              <Icon name="verified" />
              <Text style={styles.caption}>BPS Kabupaten Gresik</Text>
            </View>
            <View style={styles.line}>
              <Icon name="calendar" />
              <Text style={styles.caption}>{release.date}</Text>
            </View>
          </View>
          <Text style={styles.blueBold}>{release.subject}</Text>
          <Text style={styles.title}>{release.title}</Text>

          {release.coverUrl ? (
            <View style={styles.heroCard}>
              <Image source={{ uri: release.coverUrl }} contentFit="contain" style={styles.cover}
                accessibilityLabel={'Sampul BRS ' + release.title} />
            </View>
          ) : release.metricsKey ? (
            <View style={styles.heroCard}>
              <Image source={require('../../assets/publikasi/brs/industri.png')}
                contentFit="cover" style={styles.hero}
                accessibilityLabel="Ilustrasi kawasan industri dan pelabuhan" />
              <View style={[styles.between, styles.photoCaption]}>
                <Text style={[styles.caption, styles.fill]}>Ilustrasi kawasan industri dan pelabuhan</Text>
              </View>
            </View>
          ) : null}

          {release.metricsKey && <>
          <View style={styles.between}>
            <Text style={styles.section}>Indikator Utama</Text>
            <Text style={styles.blueBold}>Tahun {release.dataYear}</Text>
          </View>
          <View style={[styles.card, styles.metricMain]}>
            <View style={styles.moneyIcon}><Icon name="money" /></View>
            <View style={styles.fill}>
              <Text style={styles.caption}>PDRB atas dasar harga berlaku</Text>
              <Text style={styles.metricValue}>{Number.isFinite(release.nominal) ? 'Rp ' + formatBrsNumber(release.nominal, ' miliar') : '—'}</Text>
              <Text style={styles.caption}>Total tahun {release.dataYear}</Text>
            </View>
          </View>
          <View style={styles.pair}>
            <View style={[styles.card, styles.fill]}>
              <View style={styles.between}>
                <Text style={[styles.caption, styles.fill]}>Laju pertumbuhan</Text>
                <Icon name="growth" />
              </View>
              <Text style={[styles.metricValue, styles.blue]}>{formatBrsNumber(release.growth, '%')}</Text>
              <Text style={styles.caption}>{release.dataYear} dibanding {release.dataYear - 1}</Text>
            </View>
            <View style={[styles.card, styles.fill]}>
              <View style={styles.between}>
                <Text style={[styles.caption, styles.fill]}>Sektor dominan</Text>
                <Icon name="industry" />
              </View>
              <Text style={styles.metricValue}>{formatBrsNumber(release.manufacturing, '%')}</Text>
              <Text style={styles.caption}>Industri pengolahan</Text>
            </View>
          </View>
          </>}

          {release.summary ? (
            <View style={styles.card}>
              <Text style={styles.section}>Ringkasan Eksekutif</Text>
              <Text style={styles.body}>{release.summary}</Text>
            </View>
          ) : null}

          {comparison.rows.length > 0 && (
            <Comparison
              rows={comparison.rows}
              currentYear={release.dataYear}
              previousYear={comparison.previous?.dataYear}
            />
          )}

          <View style={styles.actions}>
            <Action icon="document"
              title={release.source === 'api' ? 'Unduh PDF rilis' + (release.size ? ' (' + release.size + ')' : '') : 'Buka rilis di BPS'}
              onPress={() => openBps(release.url)} wide />
            <View style={styles.pair}>
              <View style={styles.fill}>
                <Action icon="external" title="Portal Web BPS" onPress={() => openBps(brsPortal)} />
              </View>
              <View style={styles.fill}>
                <Action icon="quote" title="Salin Sitasi" onPress={() => copyCitation(release)} />
              </View>
            </View>
          </View>
        </ScrollView>
      ) : (
        <View style={styles.empty}>
          {status === 'loading' ? (
            <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat rilis" />
          ) : (
            <Text style={styles.body}>{message ?? 'Rilis tidak ditemukan.'}</Text>
          )}
          {status === 'error' && <Action icon="document" title="Coba lagi" onPress={retry} />}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4, gap: 8 },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { padding: 24, gap: 14, paddingBottom: 26 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  title: { fontFamily: fonts.bold, fontSize: 24, color: colors.black },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  smallBold: { fontFamily: fonts.bold, fontSize: 13, color: colors.black },
  blue: { color: colors.primaryBlue },
  blueBold: { color: colors.primaryBlue, fontFamily: fonts.bold, fontSize: 12 },
  section: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  heroCard: { backgroundColor: colors.white, borderRadius: 12, overflow: 'hidden' },
  hero: { width: '100%', aspectRatio: 2.22 },
  cover: { width: '100%', height: 260, backgroundColor: colors.white },
  photoCaption: { paddingHorizontal: 8, paddingVertical: 8 },
  card: { backgroundColor: colors.white, borderRadius: 12, padding: 14, gap: 8 },
  metricMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  moneyIcon: { backgroundColor: colors.infoTint, width: 48, height: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  fill: { flex: 1 },
  pair: { flexDirection: 'row', gap: 8 },
  metricValue: { marginVertical: 3, color: colors.black, fontFamily: fonts.bold, fontSize: 22 },
  body: { color: colors.textDark, fontFamily: fonts.regular, fontSize: 16, lineHeight: 22 },
  tableRow: { flexDirection: 'row', alignItems: 'center', padding: 9, gap: 6 },
  shaded: { backgroundColor: colors.background },
  indicator: { flex: 1.65 },
  number: { flex: 0.95, textAlign: 'right' },
  actions: { gap: 8, marginTop: 10 },
  action: { minHeight: 44, padding: 8, backgroundColor: colors.white, borderRadius: 8, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 6 },
  primary: { minHeight: 52, backgroundColor: colors.primaryBlue },
  buttonLabel: { flexShrink: 1, fontFamily: fonts.bold, textAlign: 'center', color: colors.black, fontSize: 14 },
  white: { color: colors.white },
  empty: { padding: 24, gap: 12, backgroundColor: colors.background },
});
