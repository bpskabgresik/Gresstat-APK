import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { profilBpsUrl, statifyUrl } from '../data/katalogLayanan';
import useBpsQuery from '../hooks/useBpsQuery';
import useReducedMotion from '../hooks/useReducedMotion';
import { getAgendaStatify } from '../services/agendaStatify';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const formatDate = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta',
});

function openBrowser(url) {
  if (typeof url !== 'string' || !url.startsWith('https://')) return;
  Linking.openURL(url).catch(() => Alert.alert('Laman belum bisa dibuka', 'Periksa koneksi internet dan coba lagi.'));
}

function Action({ label, onPress, link = false }) {
  return (
    <Pressable accessibilityRole={link ? 'link' : 'button'} style={styles.action} onPress={onPress}>
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

function ProfilBps() {
  const [failed, setFailed] = useState(false);

  return (
    <>
      <View style={styles.source}>
        <Action label="Buka profil di browser" link onPress={() => openBrowser(profilBpsUrl)} />
      </View>
      {failed ? (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.title}>BPS Kabupaten Gresik</Text>
          <Text style={styles.body}>
            BPS Kabupaten Gresik menyediakan statistik untuk wilayah Gresik melalui sensus, survei, pengolahan data, dan publikasi. Profil PPID memuat informasi umum, visi dan misi, struktur organisasi, tugas dan fungsi, serta kontak.
          </Text>
          <Text style={styles.body}>Halaman PPID belum bisa dimuat.</Text>
          <Action label="Coba lagi" onPress={() => setFailed(false)} />
        </ScrollView>
      ) : (
        <WebView style={styles.web} source={{ uri: profilBpsUrl }}
          originWhitelist={['https://*']} startInLoadingState
          mixedContentMode="never" allowFileAccess={false} setSupportMultipleWindows={false}
          onShouldStartLoadWithRequest={({ url }) => {
            if (url.startsWith('https://ppid.bps.go.id/')) return true;
            openBrowser(url);
            return false;
          }}
          onError={() => setFailed(true)}
          onHttpError={({ nativeEvent }) => {
            if (nativeEvent.url.startsWith(profilBpsUrl)) setFailed(true);
          }}
          renderLoading={() => <ActivityIndicator color={colors.primaryBlue} style={styles.loading}
            accessibilityLabel="Memuat profil BPS" />}
        />
      )}
    </>
  );
}

function AgendaStatify() {
  const { items = [], status, retry } = useBpsQuery(getAgendaStatify);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>Program kerja dan webinar mendatang</Text>
      <Action label="Buka portal STATIFY" link onPress={() => openBrowser(statifyUrl)} />
      {status === 'loading' && <ActivityIndicator color={colors.primaryBlue} accessibilityLabel="Memuat agenda" />}
      {status === 'error' && (
        <>
          <Text style={styles.body}>Agenda belum bisa dimuat.</Text>
          <Action label="Coba lagi" onPress={retry} />
        </>
      )}
      {status === 'ready' && items.length === 0 && (
        <Text style={styles.body}>Belum ada agenda mendatang yang dipublikasikan.</Text>
      )}
      {items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.body}>{item.jenis} · {formatDate.format(new Date(item.mulai))} WIB</Text>
          <Text style={styles.cardTitle}>{item.judul}</Text>
          {item.deskripsi ? <Text style={styles.body}>{item.deskripsi}</Text> : null}
          {item.url ? <Action label="Buka informasi kegiatan" link onPress={() => openBrowser(item.url)} /> : null}
        </View>
      ))}
    </ScrollView>
  );
}

export default function PanelLayanan({ panel, onClose }) {
  const reduceMotion = useReducedMotion();
  const isProfile = panel === 'profil';

  return (
    <Modal visible animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      <SafeAreaView style={styles.screen}>
        <View style={styles.header}>
          <Text style={styles.title} accessibilityRole="header">{isProfile ? 'Tentang BPS' : 'Agenda STATIFY'}</Text>
          <Action label="Tutup" onPress={onClose} />
        </View>
        {isProfile ? <ProfilBps /> : <AgendaStatify />}
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, backgroundColor: colors.white },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.textDark },
  source: { paddingHorizontal: 20, backgroundColor: colors.white },
  web: { flex: 1 },
  loading: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.background },
  content: { padding: 20, gap: 12 },
  action: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  link: { fontFamily: fonts.bold, color: colors.primaryBlue, fontSize: 14 },
  card: { padding: 16, gap: 6, borderRadius: 12, backgroundColor: colors.white },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.black },
});
