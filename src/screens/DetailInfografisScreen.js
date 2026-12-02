import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Asset } from 'expo-asset';
import * as Clipboard from 'expo-clipboard';
import {
  EncodingType,
  StorageAccessFramework,
  deleteAsync,
  readAsStringAsync,
  writeAsStringAsync,
} from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { infographics } from '../data/infografis';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import useReducedMotion from '../hooks/useReducedMotion';
import useBpsQuery from '../hooks/useBpsQuery';
import PratinjauInfografis from '../components/PratinjauInfografis';
import { getInfografisBps } from '../services/infografisBps';

import { formatIndikator, indikatorStrategis } from '../data/indikatorStrategis';
import { getIndikatorStrategis } from '../services/indikatorStrategisBps';

const icons = {
  calendar: [require('../../assets/publikasi/infografis/calendar.svg'), 12.75, 14.17],
  producer: [require('../../assets/publikasi/infografis/producer.svg'), 14.17, 12.75],
  views: [require('../../assets/publikasi/infografis/views.svg'), 15.58, 10.63],
  format: [require('../../assets/publikasi/infografis/format.svg'), 14.17, 14.17],
  zoom: [require('../../assets/publikasi/infografis/zoom.svg'), 10.83, 13.13],
  tap: [require('../../assets/publikasi/infografis/tap.svg'), 13.5, 13.5],
  selected: [require('../../assets/publikasi/infografis/selected.svg'), 13.33, 13.33],
  pdf: [require('../../assets/publikasi/infografis/pdf.svg'), 13.33, 13.33],
  download: [require('../../assets/publikasi/infografis/download.svg'), 13.33, 13.33],
  shareSheet: [require('../../assets/publikasi/infografis/share-sheet.svg'), 13.5, 15],
  quote: [require('../../assets/publikasi/infografis/quote.svg'), 12.75, 9],
  story: [require('../../assets/publikasi/infografis/story.svg'), 13.33, 16.67],
  back: [require('../../assets/publikasi/infografis/back.svg'), 16, 16],
  headerDownload: [require('../../assets/publikasi/infografis/header-download.svg'), 14.67, 14.67],
  share: [require('../../assets/publikasi/infografis/share.svg'), 16.5, 18.33],
};

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function Action({ icon, label, onPress, primary = false, iconOnly = false, disabled = false }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      accessibilityState={{ disabled }} onPress={onPress}
      style={[styles.action, iconOnly && styles.iconOnly, primary && styles.primary]}>
      <Icon name={icon} />
      {!iconOnly && <Text style={[styles.buttonText, primary && styles.white]}>{label}</Text>}
    </Pressable>
  );
}

function InfoCell({ icon, label, value }) {
  return (
    <View style={styles.infoCell}>
      <Icon name={icon} />
      <View style={styles.fill}>
        <Text style={styles.caption}>{label}</Text>
        <Text style={styles.smallBold}>{value}</Text>
      </View>
    </View>
  );
}

function DetailInfografisContoh({ navigation, item }) {
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const [zoom, setZoom] = useState(false);
  const [busy, setBusy] = useState(false);
  const inProgress = useRef(false);
  const source = item?.preview ?? item?.image;
  const title = item?.detailTitle ?? item?.title;

  async function handlePng(saveToFolder) {
    if (!source || inProgress.current) return;
    inProgress.current = true;
    setBusy(true);

    try {
      const asset = await Asset.fromModule(source).downloadAsync();
      if (!asset.localUri) throw new Error('Gambar belum dapat dimuat.');

      if (!saveToFolder || Platform.OS !== 'android') {
        if (!(await Sharing.isAvailableAsync())) throw new Error('Menu berbagi file tidak tersedia.');
        await Sharing.shareAsync(asset.localUri, { mimeType: 'image/png', UTI: 'public.png' });
        return;
      }

      const permission = await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permission.granted) return;
      const contents = await readAsStringAsync(asset.localUri, { encoding: EncodingType.Base64 });
      const name = 'GresStat_' + item.id.replace(/-/g, '_') + '_' + Date.now();
      const uri = await StorageAccessFramework.createFileAsync(permission.directoryUri, name, 'image/png');
      try {
        await writeAsStringAsync(uri, contents, { encoding: EncodingType.Base64 });
      } catch (error) {
        await deleteAsync(uri, { idempotent: true }).catch(() => {});
        throw error;
      }
      Alert.alert('Unduh Berhasil', name + '.png\nFile tersimpan di folder yang kamu pilih.');
    } catch (error) {
      Alert.alert('File belum dapat diproses', error?.message ?? 'Silakan coba lagi.');
    } finally {
      inProgress.current = false;
      setBusy(false);
    }
  }

  async function copyCitation() {
    try {
      const citation = 'GresStat. (t.t.). ' + (item.previewTitle ?? title) + ' [Infografis prototipe Figma].';
      const copied = await Clipboard.setStringAsync(citation);
      Alert.alert(copied ? 'Sitasi tersalin' : 'Sitasi belum tersalin');
    } catch {
      Alert.alert('Sitasi belum tersalin');
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {focused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Action icon="back" label="Kembali" iconOnly onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>{title ?? 'Detail Infografis'}</Text>
        {item && (
          <>
            <Action icon="headerDownload" label="Simpan PNG" iconOnly disabled={busy} onPress={() => handlePng(true)} />
            <Action icon="share" label="Bagikan gambar PNG" iconOnly disabled={busy} onPress={() => handlePng(false)} />
          </>
        )}
      </View>

      {item ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          <View style={styles.grid}>
            <InfoCell icon="calendar" label="Tanggal di prototipe" value={item.date} />
            <InfoCell icon="producer" label="Sumber visual" value="Desain Figma" />
            <InfoCell icon="views" label="Contoh tayangan" value={item.views} />
            <InfoCell icon="format" label="Format berkas" value="PNG" />
          </View>

          <View style={styles.card}>
            <View style={styles.between}>
              <Text style={styles.smallBold}>Pratinjau Lembar Infografis</Text>
              <Text style={styles.badge}>PNG</Text>
            </View>
            {item.previewTitle && <Text style={styles.caption}>{item.previewTitle}</Text>}
            <Pressable accessibilityRole="button" accessibilityLabel="Perbesar gambar" onPress={() => setZoom(true)}>
              <Image source={source} style={[styles.preview, item.preview && styles.portrait]} contentFit="contain" />
              <View style={styles.zoomTag}>
                <Icon name="zoom" />
                <Text style={[styles.buttonText, styles.white]}>Perbesar Penuh</Text>
              </View>
            </Pressable>
            <View style={styles.line}>
              <Icon name="tap" />
              <Text style={styles.caption}>Ketuk gambar untuk memperbesar</Text>
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.caption}>FORMAT UNDUHAN</Text>
            <View style={styles.options}>
              <View style={[styles.option, styles.selected]}>
                <View style={styles.fill}>
                  <Text style={styles.blueBold}>Gambar PNG</Text>
                  <Text style={styles.caption}>Resolusi aset asli</Text>
                </View>
                <Icon name="selected" />
              </View>
              <View style={styles.option}>
                <View style={styles.fill}>
                  <Text style={styles.smallBold}>PDF Vektor</Text>
                  <Text style={styles.caption}>Belum tersedia</Text>
                </View>
                <Icon name="pdf" />
              </View>
            </View>
          </View>

          <Action icon="download" label={busy ? 'Memproses PNG…' : 'Unduh Infografis (PNG)'}
            primary disabled={busy} onPress={() => handlePng(true)} />

          <View style={styles.options}>
            <View style={styles.fill}>
              <Action icon="shareSheet" label="Bagikan Lembar" disabled={busy} onPress={() => handlePng(false)} />
            </View>
            <View style={styles.fill}>
              <Action icon="quote" label="Salin Sitasi" onPress={copyCitation} />
            </View>
          </View>

          <View style={styles.line}>
            <Icon name="story" />
            <Text style={styles.sectionTitle}>Narasi Ringkas Infografis</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.blueBold}>{title}</Text>
            <Text style={styles.body}>{item.summary}</Text>
          </View>
        </ScrollView>
      ) : <Text style={styles.empty}>Infografis tidak ditemukan.</Text>}

      {item && (
        <Modal visible={zoom} animationType={reduceMotion ? "none" : "fade"} onRequestClose={() => setZoom(false)}>
          <SafeAreaView style={styles.viewer}>
            <View style={styles.viewerBar}>
              <Action icon="back" label="Tutup gambar" onPress={() => setZoom(false)} />
            </View>
            <Image source={source} style={styles.fullImage} contentFit="contain" accessibilityLabel={item.previewTitle ?? title} />
          </SafeAreaView>
        </Modal>
      )}
    </SafeAreaView>
  );
}

function DetailInfografisBps({ navigation, infographicId }) {
  const focused = useIsFocused();
  const { items, status, message, retry } = useBpsQuery(getInfografisBps, infographicId, Boolean(infographicId));
  const item = items?.[0];

  function openSource() {
    Linking.openURL(item.url).catch(() => Alert.alert('Sumber BPS belum bisa dibuka'));
  }

  function shareLink() {
    Share.share({ message: item.title + '\n' + item.url }).catch(() => Alert.alert('Tautan belum bisa dibagikan'));
  }

  async function copyCitation() {
    try {
      const citation = 'BPS Kabupaten Gresik. (' + item.releaseYear + '). ' + item.title + ' [Infografis]. ' + item.url;
      const copied = await Clipboard.setStringAsync(citation);
      Alert.alert(copied ? 'Sitasi tersalin' : 'Sitasi belum tersalin');
    } catch {
      Alert.alert('Sitasi belum tersalin');
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {focused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Action icon="back" label="Kembali" iconOnly onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Detail Infografis</Text>
        {item && <Action icon="share" label="Bagikan tautan" iconOnly onPress={shareLink} />}
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {!infographicId && <Text style={styles.body}>Infografis tidak ditemukan.</Text>}
        {infographicId && status === 'loading' && (
          <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat infografis" />
        )}
        {status === 'error' && (
          <View style={styles.card}>
            <Text style={styles.body}>{message}</Text>
            <Action icon="format" label="Coba lagi" onPress={retry} />
          </View>
        )}
        {infographicId && status === 'ready' && !item && (
          <Text style={styles.body}>Infografis tidak ditemukan.</Text>
        )}
        {item && (
          <>
            <Text style={styles.sectionTitle}>{item.title}</Text>
            <View style={styles.grid}>
              <InfoCell icon="calendar" label="Tanggal rilis" value={item.date} />
              <InfoCell icon="producer" label="Sumber" value="BPS Kabupaten Gresik" />
              <InfoCell icon="format" label="Periode data" value={String(item.dataYear)} />
              <InfoCell icon="story" label="Topik" value={item.tag} />
            </View>

            {item.imageUrl && (
              <View style={styles.card}>
                <PratinjauInfografis
                  key={item.imageUrl} url={item.imageUrl} title={item.title} style={styles.preview}
                />
              </View>
            )}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Ringkasan</Text>
              <Text style={styles.body}>{item.summary}</Text>
            </View>
            <Action icon="headerDownload" label="Buka infografis di BPS" primary onPress={openSource} />
            <Action icon="quote" label="Salin Sitasi" onPress={copyCitation} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function VisualIndikator({ navigation, indicatorId, period }) {
  const focused = useIsFocused();
  const { items, status, retry, message } = useBpsQuery(getIndikatorStrategis, indicatorId + ':' + period);
  const definition = indikatorStrategis.find((item) => item.id === indicatorId);
  const row = items?.[0];
  const formatted = definition && row ? formatIndikator(definition, row) : null;

  function openSource() {
    Linking.openURL(row.url_sumber).catch(() => Alert.alert('Sumber belum bisa dibuka'));
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      {focused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Action icon="back" label="Kembali" iconOnly onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>Visual Indikator</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {status === 'loading' && <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat indikator" />}
        {status === 'error' && (
          <View style={styles.card}>
            <Text style={styles.body}>{message}</Text>
            <Action icon="format" label="Coba lagi" onPress={retry} />
          </View>
        )}
        {status === 'ready' && !formatted && <Text style={styles.body}>Indikator tidak ditemukan.</Text>}
        {formatted && (
          <>
            <View style={[styles.card, styles.indicatorVisual]}>
              <Text style={styles.caption}>Kabupaten Gresik · {formatted.period}</Text>
              <Text style={styles.sectionTitle}>{definition.title}</Text>
              <Text style={styles.indicatorValue}>{formatted.value}{definition.unit === 'jiwa' ? ' jiwa' : ''}</Text>
              <Text style={styles.caption}>Ringkasan visual GresStat · Data BPS</Text>
            </View>
            <Action icon="story" label="Buka sumber data" primary onPress={openSource} />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export default function DetailInfografisScreen({ navigation, route }) {
  const { infographicId, indicatorId, period } = route.params ?? {};
  if (indicatorId && period) {
    return <VisualIndikator navigation={navigation} indicatorId={indicatorId} period={period} />;
  }

  const contoh = infographics.find((item) => item.id === infographicId);

  return contoh
    ? <DetailInfografisContoh navigation={navigation} item={contoh} />
    : <DetailInfografisBps navigation={navigation} infographicId={infographicId} />;
}

const styles = StyleSheet.create({
  indicatorVisual: { backgroundColor: colors.infoTint, padding: 20 },
  indicatorValue: { fontFamily: fonts.bold, fontSize: 36, color: colors.primaryBlue },
  screen: { flex: 1, backgroundColor: colors.white },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 4 },
  headerTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 20, color: colors.black, paddingHorizontal: 6 },
  scroll: { flex: 1, backgroundColor: colors.background },
  content: { gap: 12, padding: 24, paddingBottom: 30 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 8 },
  infoCell: { width: '48.5%', flexGrow: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, backgroundColor: colors.infoTint, borderRadius: 8 },
  fill: { flex: 1 },
  card: { backgroundColor: colors.white, borderRadius: 12, padding: 12, gap: 8 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { backgroundColor: colors.chipInactive, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3, color: colors.textDark, fontFamily: fonts.bold, fontSize: 12 },
  preview: { width: '100%', height: 240, backgroundColor: colors.background },
  portrait: { height: undefined, aspectRatio: 2 / 3 },
  zoomTag: { position: 'absolute', bottom: 10, right: 6, borderRadius: 8, backgroundColor: 'rgba(0,0,0,0.74)', padding: 8, flexDirection: 'row', alignItems: 'center', gap: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  options: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, backgroundColor: colors.chipInactive, borderRadius: 8, padding: 8, gap: 4, flexDirection: 'row', alignItems: 'center' },
  selected: { backgroundColor: colors.infoTint },
  action: { minHeight: 44, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: colors.chipInactive },
  iconOnly: { width: 40, backgroundColor: colors.white },
  primary: { backgroundColor: colors.primaryBlue },
  buttonText: { flexShrink: 1, textAlign: 'center', fontFamily: fonts.bold, fontSize: 14, color: colors.black },
  white: { color: colors.white },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  smallBold: { fontFamily: fonts.bold, fontSize: 14, color: colors.black },
  blueBold: { fontFamily: fonts.bold, fontSize: 16, color: colors.primaryBlue },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.textDark },
  empty: { padding: 24, fontFamily: fonts.regular, color: colors.textDark },
  viewer: { flex: 1, backgroundColor: colors.black },
  viewerBar: { alignItems: 'flex-end', padding: 8 },
  fullImage: { flex: 1, width: '100%' },
});
