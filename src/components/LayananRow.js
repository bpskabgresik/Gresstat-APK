import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { katalogLayanan, layananBeranda } from '../data/katalogLayanan';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import ServiceTile from './ServiceTile';
import PanelLayanan from './PanelLayanan';

export default function LayananRow() {
  const navigation = useNavigation();
  const [panel, setPanel] = useState(null);

  function openWebsite(item) {
    if (item.panel) {
      setPanel(item.panel);
      return;
    }
    // Layanan yang ada di dalam aplikasi dibuka langsung, bukan ke situs web.
    if (item.route) {
      navigation.navigate(item.route, item.params);
      return;
    }
    Linking.openURL(item.url).catch(() => {
      Alert.alert('Laman belum bisa dibuka', 'Periksa koneksi internet dan coba lagi.');
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.heading}>
          <Text style={styles.title}>Layanan GresStat</Text>
          <Text style={styles.caption}>{katalogLayanan.length} layanan tersedia</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => navigation.navigate('DetailLayanan')}
          style={styles.all}
        >
          <Text style={styles.link}>Lihat Semua</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tiles}>
        {layananBeranda.map((item) => (
          <ServiceTile key={item.id} item={item} compact external={!item.panel && !item.route} onPress={() => openWebsite(item)} />
        ))}
      </ScrollView>
      {panel && <PanelLayanan panel={panel} onClose={() => setPanel(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 10 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 24 },
  heading: { flex: 1, gap: 3 },
  title: { fontFamily: fonts.bold, fontSize: 20, color: colors.black },
  caption: { fontFamily: fonts.regular, fontSize: 12, color: colors.textDark },
  all: { minHeight: 44, justifyContent: 'center' },
  link: { fontFamily: fonts.bold, fontSize: 14, color: colors.primaryBlue },
  tiles: { gap: 10, paddingHorizontal: 24 },
});
