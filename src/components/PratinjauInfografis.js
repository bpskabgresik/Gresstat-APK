import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';

export default function PratinjauInfografis({ url, title, style, contentFit = 'contain' }) {
  const [failedUrl, setFailedUrl] = useState(null);

  if (!url || failedUrl === url) {
    return (
      <View style={[styles.placeholder, style]}>
        <Text style={styles.caption}>Lihat infografis di sumber BPS.</Text>
      </View>
    );
  }

  return (
    <Image source={{ uri: url }} accessibilityLabel={title} style={style}
      contentFit={contentFit} onError={() => setFailedUrl(url)} />
  );
}

const styles = StyleSheet.create({
  placeholder: { alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: colors.background },
  caption: { fontFamily: fonts.regular, textAlign: 'center', color: colors.textDark, fontSize: 12 },
});
