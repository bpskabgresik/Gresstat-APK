import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const links = {
  home: 'https://gresikkab.bps.go.id/id',
  partners: 'https://mitra.bps.go.id/',
  feedback: 'https://ppid.bps.go.id/app/konten/3525/Layanan-BPS.html',
  publications: 'https://gresikkab.bps.go.id/id/publication',
};

const icons = {
  download: [require('../../assets/profil/download.svg'), 12, 12],
  consult: [require('../../assets/profil/consult.svg'), 15, 13.5],
  bookmark: [require('../../assets/profil/bookmark.svg'), 10.5, 13.5],
  calendar: [require('../../assets/profil/calendar.svg'), 18, 20],
  partners: [require('../../assets/profil/partners.svg'), 20, 10],
  arrow: [require('../../assets/profil/arrow.svg'), 6.17, 10],
  feedback: [require('../../assets/profil/feedback.svg'), 16.67, 16.67],
  publications: [require('../../assets/profil/publications.svg'), 16.67, 13.33],
  format: [require('../../assets/profil/format.svg'), 13.33, 13.33],
  notification: [require('../../assets/publikasi/notification.svg'), 24, 24],
};

async function openLink(url) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Tautan belum bisa dibuka', 'Periksa koneksi internet dan coba lagi.');
  }
}

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function Shortcut({ icon, label, orange = false, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.shortcut}>
      <View style={[styles.shortcutIcon, orange && styles.orange]}>
        <Icon name={icon} />
      </View>
      <Text style={styles.shortcutLabel}>{label}</Text>
    </Pressable>
  );
}

function ServiceRow({ icon, title, description, primary = false, onPress }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.row}>
      <View style={[styles.rowIcon, primary && styles.primary]}>
        <Icon name={icon} />
      </View>
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.caption}>{description}</Text>
      </View>
      <Icon name="arrow" />
    </Pressable>
  );
}

export default function ProfilScreen({ navigation }) {
  const focused = useIsFocused();

  function openConsultation() {
    navigation.navigate('KonsultasiPst');
  }

  function showFormats() {
    Alert.alert(
      'Format Unduhan',
      'CSV: tabel PDRB di Data Strategis.\nPNG: gambar pada Detail Infografis.\nPDF: dokumen publikasi dan BRS melalui portal BPS.',
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      {focused && <StatusBar style="dark" />}
      <View style={styles.header}>
        <Image source={require('../../assets/publikasi/logo.svg')}
          style={styles.logo} contentFit="contain" accessibilityLabel="GresStat" />
        <Pressable accessibilityRole="button" accessibilityLabel="Notifikasi"
          onPress={() => Alert.alert('Notifikasi', 'Layar notifikasi belum tersedia pada tahap ini.')}
          style={styles.bell}>
          <Icon name="notification" />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.profileCard}>
          <Text style={styles.profileTitle}>GresStat</Text>
          <Text style={styles.profileBody}>Data dan layanan statistik Kabupaten Gresik</Text>
          <Pressable accessibilityRole="link" style={styles.profileLink} onPress={() => openLink(links.home)}>
            <Text style={styles.profileLinkText}>Situs BPS Kabupaten Gresik</Text>
          </Pressable>
        </View>

        <View style={styles.shortcuts}>
          <Shortcut icon="download" label="Data Strategis" onPress={() => navigation.navigate('Data Strategis')} />
          <Shortcut icon="consult" label="Tanya PST" orange onPress={openConsultation} />
          <Shortcut icon="bookmark" label="Publikasi" onPress={() => navigation.navigate('Publikasi')} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data & Layanan BPS</Text>
          <ServiceRow icon="calendar" title="Konsultasi PST Online"
            description="Tanyakan data atau indikator statistik" primary onPress={openConsultation} />
          <ServiceRow icon="partners" title="Portal SOBAT BPS Mitra"
            description="Rekrutmen mitra sensus dan survei" onPress={() => openLink(links.partners)} />
          <ServiceRow icon="feedback" title="Saran & Pengaduan"
            description="Kanal layanan resmi BPS Kabupaten Gresik" onPress={() => openLink(links.feedback)} />
          <ServiceRow icon="publications" title="Katalog Publikasi BPS"
            description="Telusuri terbitan resmi berdasarkan tahun" onPress={() => openLink(links.publications)} />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Unduhan</Text>
          <ServiceRow icon="format" title="Format Unduhan"
            description="CSV, PNG, dan PDF" onPress={showFormats} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingBottom: 10 },
  logo: { width: 88, height: 39 },
  bell: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  content: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 28, gap: 16 },
  profileCard: { backgroundColor: colors.primaryDark, borderRadius: 16, padding: 20, gap: 5, minHeight: 146 },
  profileTitle: { fontFamily: fonts.bold, fontSize: 26, color: colors.white },
  profileBody: { fontFamily: fonts.regular, fontSize: 16, color: colors.background },
  profileLink: { alignSelf: 'flex-start', justifyContent: 'center', minHeight: 38, marginTop: 6 },
  profileLinkText: { fontFamily: fonts.bold, fontSize: 14, color: colors.white, textDecorationLine: 'underline' },
  shortcuts: { flexDirection: 'row', gap: 8 },
  shortcut: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, gap: 8, minHeight: 83, borderRadius: 12, paddingHorizontal: 4, paddingVertical: 8 },
  shortcutIcon: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.infoTint },
  orange: { backgroundColor: 'rgba(249,115,22,0.1)' },
  shortcutLabel: { color: colors.black, fontFamily: fonts.bold, fontSize: 12, textAlign: 'center' },
  section: { gap: 8, marginTop: 8 },
  sectionTitle: { color: colors.black, fontFamily: fonts.bold, fontSize: 16, marginBottom: 4 },
  row: { backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 70, borderRadius: 12, padding: 12 },
  rowIcon: { width: 40, height: 40, borderRadius: 8, backgroundColor: colors.infoTint, alignItems: 'center', justifyContent: 'center' },
  primary: { backgroundColor: colors.primaryBlue },
  rowText: { flex: 1, gap: 3 },
  rowTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
});
