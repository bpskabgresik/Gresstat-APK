import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

const EMAIL = 'bps3525@bps.go.id';
const PHONE = '+62313954787';
const surface = '#F1F4F8';

const icons = {
  agent: [require('../../assets/pst/agent.svg'), 18.33, 16.5],
  verified: [require('../../assets/pst/verified.svg'), 16.5, 15.75],
  inflation: [require('../../assets/pst/inflation.svg'), 13.33, 8],
  pdrb: [require('../../assets/pst/pdrb.svg'), 10.67, 10.67],
  letter: [require('../../assets/pst/letter.svg'), 8.33, 13.33],
  calendar: [require('../../assets/pst/calendar.svg'), 12, 13.33],
  thanks: [require('../../assets/pst/thanks.svg'), 14, 13.33],
  attachment: [require('../../assets/pst/attachment.svg'), 11.46, 18.33],
  send: [require('../../assets/pst/send.svg'), 15.83, 13.33],
  back: [require('../../assets/pst/back.svg'), 16, 16],
  phone: [require('../../assets/pst/phone.svg'), 16.5, 16.5],
};

const topics = [
  ['inflation', 'Tanya Rilis Inflasi Terbaru', 'Mohon informasi rilis inflasi terbaru yang tersedia untuk Kabupaten Gresik.'],
  ['pdrb', 'Konsultasi Data PDRB', 'Saya ingin berkonsultasi tentang data PDRB Kabupaten Gresik.'],
];

const quickReplies = [
  ['letter', 'Kirim Surat Pengantar', 'Saya ingin menyampaikan surat pengantar untuk permohonan data.'],
  ['calendar', 'Tanya Jadwal Konsultasi', 'Mohon informasi jadwal konsultasi PST BPS Kabupaten Gresik.'],
  ['thanks', 'Terima kasih, sangat membantu!', 'Terima kasih atas bantuan Tim PST BPS Kabupaten Gresik.'],
];

function Icon({ name }) {
  const [source, width, height] = icons[name];
  return <Image source={source} style={{ width, height }} contentFit="contain" />;
}

function IconButton({ icon, label, onPress, highlighted = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[styles.iconButton, highlighted && styles.sendButton]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

function QuickActions({ items, onSelect }) {
  return (
    <View style={styles.actions}>
      {items.map(([icon, label, message]) => (
        <Pressable
          key={icon}
          accessibilityRole="button"
          style={styles.chip}
          onPress={() => onSelect(message)}
        >
          <Icon name={icon} />
          <Text style={styles.smallBold}>{label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function KonsultasiPstScreen({ navigation, route }) {
  const [draft, setDraft] = useState(route.params?.draft ?? '');

  async function openChannel(url, fallback) {
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Kanal belum bisa dibuka', fallback);
    }
  }

  function openEmail(includeAttachment = false) {
    const message = draft.trim();

    if (!message && !includeAttachment) {
      Alert.alert('Tulis pertanyaan terlebih dahulu');
      return;
    }

    const subject = encodeURIComponent('Konsultasi PST GresStat');
    const body = encodeURIComponent(message);
    openChannel(
      `mailto:${EMAIL}?subject=${subject}&body=${body}`,
      `Anda dapat menghubungi BPS Kabupaten Gresik melalui ${EMAIL}.`,
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <IconButton icon="back" label="Kembali" onPress={() => navigation.goBack()} />
          <View style={[styles.avatar, styles.headerAvatar]}>
            <Icon name="agent" />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.title}>Statistik BPS Gresik</Text>
            <Text style={styles.subtitle}>Pelayanan Statistik Terpadu</Text>
          </View>
          <IconButton
            icon="phone"
            label="Telepon kantor BPS Gresik"
            onPress={() => openChannel(`tel:${PHONE}`, 'Nomor kantor BPS Gresik: (031) 3954787.')}
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <View style={styles.cardHeading}>
              <View style={[styles.avatar, styles.verifiedAvatar]}>
                <Icon name="verified" />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.cardTitle}>Konsultasi Terverifikasi PST</Text>
                <Text style={styles.caption}>Kabupaten Gresik - Jawa Timur</Text>
              </View>
            </View>
            <Text style={styles.caption}>
              Siapkan pertanyaan tentang data statistik, indikator daerah, atau
              kebutuhan riset. Lanjutkan konsultasi melalui email BPS Gresik.
            </Text>
          </View>

          <QuickActions items={topics} onSelect={setDraft} />

          <View style={styles.datePill}>
            <Text style={styles.caption}>Panduan konsultasi</Text>
          </View>

          <View style={styles.messageRow}>
            <View style={[styles.avatar, styles.messageAvatar]}>
              <Icon name="agent" />
            </View>
            <View style={styles.messageColumn}>
              <Text style={styles.caption}>
                <Text style={styles.smallBold}>Mintik</Text> · PST Gresik
              </Text>
              <View style={styles.bubble}>
                <Text style={styles.body}>
                  Halo, Bapak/Ibu! Topik apa yang ingin dikonsultasikan?
                  Pilih salah satu topik atau tulis kebutuhan data Anda di bawah.
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.quickReplies}>
            <Text style={styles.smallBold}>Tanggapan Cepat</Text>
            <QuickActions items={quickReplies} onSelect={setDraft} />
          </View>
        </ScrollView>

        <Text style={styles.footer}>
          Pertanyaan dan lampiran dikirim melalui aplikasi email Anda.
        </Text>

        <SafeAreaView edges={['bottom']} style={styles.composer}>
          <View style={styles.composerRow}>
            <IconButton
              icon="attachment"
              label="Buka email untuk menambahkan lampiran"
              onPress={() => openEmail(true)}
            />
            <TextInput
              accessibilityLabel="Pertanyaan data statistik"
              placeholder="Ketik pertanyaan data statistik..."
              placeholderTextColor={colors.textDark}
              value={draft}
              onChangeText={setDraft}
              multiline
              style={styles.input}
            />
            <IconButton
              icon="send"
              label="Buka draf email konsultasi"
              onPress={() => openEmail()}
              highlighted
            />
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.white },
  screen: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingHorizontal: 12, paddingBottom: 10, backgroundColor: colors.white,
  },
  headerText: { flex: 1, gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: '#181C1F' },
  subtitle: { fontFamily: fonts.regular, fontSize: 16, color: colors.textDark },
  avatar: { alignItems: 'center', justifyContent: 'center', backgroundColor: colors.infoTint, borderRadius: 999 },
  headerAvatar: { width: 44, height: 48 },
  verifiedAvatar: { width: 28, height: 28 },
  messageAvatar: { width: 32, height: 35 },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 22 },
  sendButton: { backgroundColor: colors.primaryBlue },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingTop: 16, paddingBottom: 14, gap: 12 },
  card: { backgroundColor: colors.white, padding: 16, borderRadius: 12, gap: 8 },
  cardHeading: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 16, color: '#181C1F' },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  smallBold: { fontFamily: fonts.bold, fontSize: 12, color: '#181C1F' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    minHeight: 32, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: colors.white,
  },
  datePill: { alignSelf: 'center', marginTop: 6, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: '#E5E8EC' },
  messageRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  messageColumn: { flex: 1, maxWidth: 273, gap: 4 },
  bubble: { backgroundColor: colors.white, padding: 16, borderRadius: 16, borderTopLeftRadius: 2 },
  body: { fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  quickReplies: { marginTop: 'auto', paddingTop: 12, gap: 6 },
  footer: {
    backgroundColor: surface, textAlign: 'center', paddingHorizontal: 16, paddingVertical: 8,
    fontFamily: fonts.regular, fontSize: 12, color: '#434655',
  },
  composer: { backgroundColor: colors.white },
  composerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  input: {
    flex: 1, minHeight: 44, maxHeight: 104, borderRadius: 22, paddingHorizontal: 14,
    paddingVertical: 10, backgroundColor: surface, fontFamily: fonts.regular, fontSize: 16, color: colors.black,
  },
});