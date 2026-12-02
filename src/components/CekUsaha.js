import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

const TABS = ['Aktivitas Usaha', 'Daftar Perusahaan'];

export default function CekUsaha({ items }) {
const [tab, setTab] = useState(0);
const [query, setQuery] = useState('');

// Saring daftar berdasarkan nama atau kode yang diketik
const q = query.trim().toLowerCase();
const hasil = items.filter(
(it) => it.nama.toLowerCase().includes(q) || it.kode.includes(q)
);

return (
<View style={styles.wrapper}>
<View style={styles.header}>
<Text style={styles.title}>Cek Usaha Khas Gresik</Text>
<View style={styles.badge}>
<Text style={styles.badgeText}>Terverifikasi</Text>
</View>
</View>

  <View style={styles.tabs}>
    {TABS.map((name, index) => (
      <Pressable
        key={name}
        style={[styles.tab, index === tab && styles.tabActive]}
        onPress={() => setTab(index)}
      >
        <Text style={[styles.tabText, index === tab && styles.tabTextActive]}>{name}</Text>
      </Pressable>
    ))}
  </View>

  {tab === 0 ? (
    <View style={styles.content}>
      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Cari aktivitas (misal: Ikan, Kayu, Industri)..."
        placeholderTextColor={colors.textSecondary}
      />

      {hasil.length === 0 ? (
        <Text style={styles.empty}>Aktivitas usaha tidak ditemukan.</Text>
      ) : (
        hasil.map((it) => (
          <View key={it.id} style={styles.item}>
            <View style={styles.kategori}>
              <Text style={styles.kategoriText}>{it.kategori}</Text>
            </View>
            <View style={styles.itemText}>
              <Text style={styles.kode}>{it.kode}</Text>
              <Text style={styles.nama}>{it.nama}</Text>
            </View>
          </View>
        ))
      )}

      <Text style={styles.link}>Lihat Semua 1.800+ Kode KBLI</Text>
    </View>
  ) : (
    <View style={styles.content}>
      <Text style={styles.empty}>
        Daftar perusahaan akan tampil di sini setelah sumber datanya disambungkan.
      </Text>
    </View>
  )}
</View>

);
}

const styles = StyleSheet.create({
wrapper: { paddingHorizontal: 24, gap: 12 },
header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
title: { fontFamily: fonts.bold, fontSize: sizes.subheading, color: colors.black },
badge: {
backgroundColor: colors.successTint,
borderWidth: 1,
borderColor: colors.success,
borderRadius: 20,
paddingHorizontal: 10,
paddingVertical: 2,
},
badgeText: { fontFamily: fonts.bold, fontSize: sizes.caption, color: colors.success },
tabs: {
flexDirection: 'row',
backgroundColor: colors.chipInactive,
borderRadius: 20,
padding: 4,
},
tab: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 16 },
tabActive: { backgroundColor: colors.primaryBlue },
tabText: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.textDark },
tabTextActive: { color: colors.white },
content: { gap: 12 },
search: {
backgroundColor: colors.white,
borderWidth: 1,
borderColor: colors.border,
borderRadius: 12,
paddingHorizontal: 14,
paddingVertical: 10,
fontFamily: fonts.regular,
fontSize: sizes.bodySmall,
color: colors.black,
},
item: {
flexDirection: 'row',
alignItems: 'center',
gap: 12,
backgroundColor: colors.white,
borderWidth: 1,
borderColor: colors.border,
borderRadius: 12,
padding: 12,
},
kategori: {
width: 32,
height: 32,
borderRadius: 8,
backgroundColor: colors.infoTint,
alignItems: 'center',
justifyContent: 'center',
},
kategoriText: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.primaryBlue },
itemText: { flex: 1 },
kode: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.black },
nama: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textDark },
empty: { fontFamily: fonts.regular, fontSize: sizes.bodySmall, color: colors.textSecondary },
link: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.info, textAlign: 'center' },
});