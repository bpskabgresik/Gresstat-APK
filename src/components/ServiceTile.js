import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import useReducedMotion from '../hooks/useReducedMotion';

const categoryColors = {
  'Data & Rilis': '#112D62',
  Konsultasi: '#193354',
  Portal: '#142A54',
  Kelembagaan: '#192C50',
};

const iconAssets = {
  'antrian': [require('../../assets/layanan/antrian.svg'), 25, 20],
  'brs': [require('../../assets/layanan/brs.svg'), 25, 22.5],
  'data-strategis': [require('../../assets/layanan/data-strategis.svg'), 22.5, 22.5],
  'indah': [require('../../assets/layanan/indah.svg'), 30, 28.75],
  'infografis': [require('../../assets/layanan/infografis.svg'), 22.5, 22.5],
  'konsultasi': [require('../../assets/layanan/konsultasi.svg'), 25, 22.5],
  'lainnya': [require('../../assets/layanan/lainnya.svg'), 20, 5],
  'magang': [require('../../assets/layanan/magang.svg'), 27.5, 22.5],
  'mitra': [require('../../assets/layanan/mitra.svg'), 27.5, 20],
  'pengaduan': [require('../../assets/layanan/pengaduan.svg'), 25, 20],
  'ppid': [require('../../assets/layanan/ppid.svg'), 25, 25],
  'publikasi': [require('../../assets/layanan/publikasi.svg'), 27.5, 20],
  'romantik': [require('../../assets/layanan/romantik.svg'), 25, 20.0938],
  'sipotik': [require('../../assets/layanan/sipotik.svg'), 22.5, 26.875],
  'skm': [require('../../assets/layanan/skm.svg'), 26.25, 25],
  'statify': [require('../../assets/layanan/statify.svg'), 27.5, 21.25],
  'tabel': [require('../../assets/layanan/tabel.svg'), 25, 16.25],
  'tentang': [require('../../assets/layanan/tentang.svg'), 25, 25],
  'website': [require('../../assets/layanan/website.svg'), 25, 22.5],
};

function ServiceIcon({ id }) {
  const [source, width, height] = iconAssets[id];

  return (
    <View style={styles.iconBox}>
      <Image source={source} contentFit="contain" style={{ width, height }} />
    </View>
  );
}

export default function ServiceTile({ item, onPress, style, compact = false, external = false }) {
  return (
    <Pressable
      accessibilityRole={external ? 'link' : 'button'}
      accessibilityLabel={item.label}
      accessibilityHint={external ? 'Membuka situs BPS di browser' : 'Membuka layanan'}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        { backgroundColor: categoryColors[item.category] ?? colors.primaryDark },
        compact && styles.compact,
        style,
        pressed && styles.pressed,
      ]}
    >
      <ServiceIcon id={item.icon ?? item.id} />
      <Text style={styles.tileLabel}>{item.label}</Text>
    </Pressable>
  );
}

export function ServiceDetailSheet({ item, onClose, navigation }) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();

  if (!item) return null;

  async function openDestination() {
    onClose();

    if (item.route) {
      navigation.navigate(item.route, item.params);
      return;
    }

    try {
      await Linking.openURL(item.url);
    } catch {
      Alert.alert('Laman belum bisa dibuka', 'Coba lagi saat terhubung ke internet.');
    }
  }

  return (
    <Modal visible transparent animationType={reduceMotion ? "none" : "fade"} onRequestClose={onClose}>
      <View style={[styles.overlay, { paddingBottom: Math.max(16, insets.bottom) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={styles.sheet} accessibilityViewIsModal>
          <ScrollView bounces={false} contentContainerStyle={styles.sheetContent}>
            <View style={[styles.sheetIcon, { backgroundColor: categoryColors[item.category] }]}>
              <ServiceIcon id={item.icon ?? item.id} />
            </View>
            <Text style={styles.category}>{item.category}</Text>
            <Text style={styles.sheetTitle} accessibilityRole="header">{item.label}</Text>
            <Text style={styles.description}>{item.description}</Text>
            {(item.route || item.url) && (
              <Pressable accessibilityRole="button" onPress={openDestination} style={styles.primary}>
                <Text style={styles.primaryLabel}>{item.url ? 'Buka situs BPS' : 'Buka layanan'}</Text>
              </Pressable>
            )}
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.close}>
              <Text style={styles.closeLabel}>Tutup</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  tile: { minHeight: 108, borderRadius: 15, padding: 8, gap: 8, alignItems: 'center', justifyContent: 'center' },
  compact: { width: 90, minHeight: 97 },
  pressed: { opacity: 0.8 },
  iconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  tileLabel: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 16, color: colors.white, textAlign: 'center' },
  overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: 16, backgroundColor: 'rgba(7,18,39,0.60)' },
  sheet: { width: '100%', maxWidth: 440, maxHeight: '85%', borderRadius: 22, overflow: 'hidden', backgroundColor: colors.white },
  sheetContent: { padding: 20, gap: 8 },
  sheetIcon: { alignSelf: 'flex-start', borderRadius: 15, padding: 6, marginBottom: 4 },
  category: { fontFamily: fonts.bold, color: colors.primaryBlue, fontSize: 12 },
  sheetTitle: { fontFamily: fonts.bold, color: colors.black, fontSize: 24 },
  description: { fontFamily: fonts.regular, color: colors.textDark, fontSize: 16, lineHeight: 22 },
  primary: { alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.primaryBlue, minHeight: 44, marginTop: 10, padding: 8 },
  primaryLabel: { fontFamily: fonts.bold, color: colors.white, fontSize: 14 },
  close: { alignItems: 'center', justifyContent: 'center', minHeight: 44, padding: 8 },
  closeLabel: { fontFamily: fonts.bold, color: colors.textDark, fontSize: 14 },
});
