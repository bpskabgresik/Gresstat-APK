import { useState } from 'react';
import { View, Text, Image, ScrollView, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import AppIcon from './AppIcon';
import { panahKanan } from '../assets/icons';
import { colors } from '../theme/colors';
import { fonts, sizes } from '../theme/typography';

const GAP = 8;

export default function BannerBerita({ items }) {
const { width } = useWindowDimensions();
const cardWidth = width - 48;
const [active, setActive] = useState(0);

// Hitung kartu ke berapa yang sedang terlihat setelah geseran selesai
const onScrollEnd = (e) => {
const index = Math.round(e.nativeEvent.contentOffset.x / (cardWidth + GAP));
setActive(index);
};

return (
<View>
<ScrollView
horizontal
showsHorizontalScrollIndicator={false}
snapToInterval={cardWidth + GAP}
decelerationRate="fast"
onMomentumScrollEnd={onScrollEnd}
contentContainerStyle={styles.list}
>
{items.map((item) => (
<View key={item.id} style={[styles.card, { width: cardWidth }]}>
<Image source={item.image} style={styles.image} resizeMode="cover" />
<View style={styles.overlay} />
<View style={styles.caption}>
<Text style={styles.title} numberOfLines={3}>{item.title}</Text>
<Pressable style={styles.button}>
<Text style={styles.buttonText}>Lihat</Text>
<AppIcon icon={panahKanan} />
</Pressable>
</View>
</View>
))}
</ScrollView>

  <View style={styles.dots}>
    {items.map((item, index) => (
      <View key={item.id} style={index === active ? styles.dotActive : styles.dot} />
    ))}
  </View>
</View>

);
}

const styles = StyleSheet.create({
list: { paddingHorizontal: 24, gap: GAP },
card: { height: 160, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.borderStrong },
image: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
overlay: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 58, backgroundColor: colors.primaryDark, opacity: 0.5 },
caption: {
position: 'absolute',
left: 14,
right: 14,
bottom: 12,
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-between',
gap: 16,
},
title: { flex: 1, fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.background },
button: {
flexDirection: 'row',
alignItems: 'center',
justifyContent: 'space-between',
gap: 6,
backgroundColor: colors.primaryBlue,
borderRadius: 20,
paddingHorizontal: 10,
paddingVertical: 2,
},
buttonText: { fontFamily: fonts.bold, fontSize: sizes.bodySmall, color: colors.background },
dots: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, marginTop: 8 },
dot: { width: 12, height: 12, borderRadius: 20, backgroundColor: colors.borderStrong },
dotActive: { width: 48, height: 12, borderRadius: 20, backgroundColor: colors.primaryBlue },
});