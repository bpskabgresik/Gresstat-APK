import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabIcon } from '../assets/tabIcons';
import { colors } from '../theme/colors';
import { fonts } from '../theme/typography';
import AppIcon from './AppIcon';

const ACTIVE_WIDTHS = {
  Beranda: 106,
  'Data Strategis': 134,
  Publikasi: 108,
  Berita: 93,
  Profil: 93,
};
const INACTIVE_COLOR = '#AAB2C2';
const MOTION_DURATION = 220;

function getTabLayout(width, names, activeIndex, fontScale) {
  if (names.length === 1) return { activeWidth: width, activeLeft: 0, widths: [width] };

  const minimumWidth = Math.min(44, width / names.length);
  const preferredWidth = ACTIVE_WIDTHS[names[activeIndex]] ?? 110;
  const activeWidth = Math.min(
    width - minimumWidth * (names.length - 1),
    preferredWidth + (preferredWidth - 48) * Math.max(0, fontScale - 1),
  );
  const inactiveWidth = (width - activeWidth) / (names.length - 1);

  return {
    activeWidth,
    activeLeft: inactiveWidth * activeIndex,
    widths: names.map((_, index) => index === activeIndex ? activeWidth : inactiveWidth),
  };
}

export default function TabBarPill({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(true);
  const namesKey = state.routes.map((route) => route.name).join('|');
  const [widths] = useState(() => new Map(
    state.routes.map((route) => [route.name, new Animated.Value(0)]),
  ));
  const pillLeft = useRef(new Animated.Value(0)).current;
  const pillWidth = useRef(new Animated.Value(0)).current;
  const labelOpacity = useRef(new Animated.Value(1)).current;
  const previousLayout = useRef(null);

  useEffect(() => {
    let mounted = true;
    let receivedChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      receivedChange = true;
      setReduceMotion(value);
    });

    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted && !receivedChange) setReduceMotion(value);
    }).catch(() => {});

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  useLayoutEffect(() => {
    if (width <= 0) return undefined;

    const names = namesKey.split('|');
    const layout = getTabLayout(width, names, state.index, fontScale);
    const previous = previousLayout.current;
    const snap = reduceMotion || previous?.width !== width || previous?.index === state.index;
    previousLayout.current = { width, index: state.index };

    const values = [[pillLeft, layout.activeLeft], [pillWidth, layout.activeWidth]];
    names.forEach((name, index) => {
      if (!widths.has(name)) widths.set(name, new Animated.Value(layout.widths[index]));
      values.push([widths.get(name), layout.widths[index]]);
    });

    if (snap) {
      values.forEach(([value, target]) => value.setValue(target));
      labelOpacity.setValue(1);
      return undefined;
    }

    labelOpacity.setValue(0);
    values.push([labelOpacity, 1]);
    const transition = Animated.parallel(values.map(([value, toValue]) =>
      Animated.timing(value, {
        toValue,
        duration: MOTION_DURATION,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
        isInteraction: false,
      }),
    ));
    transition.start();
    return () => transition.stop();
  }, [width, namesKey, state.index, fontScale, reduceMotion, widths, pillLeft, pillWidth, labelOpacity]);

  return (
    <View style={[
      styles.container,
      {
        paddingLeft: Math.max(insets.left, 16),
        paddingRight: Math.max(insets.right, 16),
        paddingBottom: Math.max(insets.bottom, 8),
      },
    ]}>
      <View style={styles.bar}>
        <View style={styles.row} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
          {width > 0 && (
            <Animated.View pointerEvents="none" style={[styles.pill, { left: pillLeft, width: pillWidth }]} />
          )}

          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const active = state.index === index;
            const label = options.tabBarLabel ?? options.title ?? route.name;
            const displayLabel = typeof label === 'string' ? label : route.name;
            const cellWidth = widths.get(route.name);

            function onPress() {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            }

            return (
              <Animated.View key={route.key} style={width > 0 && cellWidth ? { width: cellWidth } : styles.initialCell}>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? displayLabel}
                  accessibilityState={{ selected: active }}
                  testID={options.tabBarButtonTestID ?? options.tabBarTestID}
                  onPress={onPress}
                  onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
                  style={[styles.tab, width === 0 && active && styles.firstPill]}
                >
                  <AppIcon icon={tabIcon(route.name, active ? colors.primaryBlue : INACTIVE_COLOR)} />
                  {active && (
                    <Animated.Text style={[styles.label, { opacity: labelOpacity }]} numberOfLines={1}>
                      {displayLabel}
                    </Animated.Text>
                  )}
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: colors.background, paddingTop: 6 },
  bar: {
    minHeight: 56, paddingVertical: 6, paddingHorizontal: 8, borderRadius: 40,
    backgroundColor: colors.primaryDark, elevation: 3,
    shadowColor: colors.black, shadowOpacity: 0.14, shadowRadius: 5, shadowOffset: { width: 0, height: 2 },
  },
  row: { minHeight: 44, flexDirection: 'row' },
  initialCell: { flex: 1 },
  pill: { position: 'absolute', top: 3, bottom: 3, borderRadius: 24, backgroundColor: colors.white },
  tab: {
    flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 6, gap: 6, overflow: 'hidden',
  },
  firstPill: { borderRadius: 24, backgroundColor: colors.white },
  label: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.primaryBlue },
});
