import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { ART } from './welcome-art';

export type WelcomeSlide = {
  title: string;
  body: string;
  Art: (props: { active: boolean }) => React.ReactElement;
};

const COLORS = { background: ART.navy, title: ART.yellow, body: '#D4D6F5', dot: 'rgba(255,255,255,0.35)' };

/** One slide: the picture, then its title and text. */
export function WelcomeSlideView({ slide, active, width, fontFamily }: {
  slide: WelcomeSlide;
  active: boolean;
  width: number;
  fontFamily?: { bold?: string; regular?: string };
}) {
  const { Art } = slide;
  return (
    <View style={[styles.slide, { width }]}>
      <View style={styles.art}><Art active={active} /></View>
      <Text style={[styles.title, fontFamily?.bold ? { fontFamily: fontFamily.bold } : null]}>{slide.title}</Text>
      <Text style={[styles.body, fontFamily?.regular ? { fontFamily: fontFamily.regular } : null]}>{slide.body}</Text>
    </View>
  );
}

/**
 * Swipeable welcome slides shown the first time the app opens: Skip, Next, and Get started on the
 * last slide. `onDone` is called for both Skip and Get started.
 */
export function WelcomeScreen({ slides, onDone, doneLabel = 'Get started', fontFamily }: {
  slides: WelcomeSlide[];
  onDone: () => void;
  doneLabel?: string;
  fontFamily?: { bold?: string; regular?: string; semibold?: string };
}) {
  const { width } = useWindowDimensions();
  const scroller = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);
  const last = index === slides.length - 1;

  const onScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(event.nativeEvent.contentOffset.x / Math.max(1, width));
    if (next !== index) setIndex(Math.min(slides.length - 1, Math.max(0, next)));
  };

  const goTo = (next: number) => {
    scroller.current?.scrollTo({ x: next * width, animated: true });
    setIndex(next);
  };

  const buttonFont = fontFamily?.semibold ? { fontFamily: fontFamily.semibold } : null;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <ScrollView
        ref={scroller}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.pager}
      >
        {slides.map((slide, position) => (
          <WelcomeSlideView key={slide.title} slide={slide} active={position === index} width={width} fontFamily={fontFamily} />
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Slide ${index + 1} of ${slides.length}`}>
          {slides.map((slide, position) => (
            <Dot key={slide.title} active={position === index} />
          ))}
        </View>
        {last ? (
          <Pressable accessibilityRole="button" onPress={onDone} style={[styles.primary, styles.wide]}>
            <Text style={[styles.primaryText, buttonFont]}>{doneLabel}</Text>
          </Pressable>
        ) : (
          <View style={styles.row}>
            <Pressable accessibilityRole="button" onPress={onDone} style={styles.skip} hitSlop={6}>
              <Text style={[styles.skipText, buttonFont]}>Skip</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => goTo(index + 1)} style={styles.primary}>
              <Text style={[styles.primaryText, buttonFont]}>Next</Text>
            </Pressable>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

function Dot({ active }: { active: boolean }) {
  const width = useRef(new Animated.Value(active ? 26 : 8)).current;
  useEffect(() => {
    Animated.timing(width, { toValue: active ? 26 : 8, duration: 220, useNativeDriver: false }).start();
  }, [active, width]);
  return <Animated.View style={[styles.dot, { width, backgroundColor: active ? ART.yellow : COLORS.dot }]} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: 28, justifyContent: 'center' },
  art: { width: '100%', maxWidth: 420, alignSelf: 'center', marginBottom: 28 },
  title: { color: COLORS.title, fontSize: 28, lineHeight: 35, fontWeight: '700', letterSpacing: -0.3 },
  body: { color: COLORS.body, fontSize: 16, lineHeight: 24, marginTop: 12 },
  footer: { paddingHorizontal: 28, paddingBottom: 18, gap: 26 },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { height: 8, borderRadius: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  skip: { minWidth: 104, height: 52, borderRadius: 26, borderWidth: 2, borderColor: 'rgba(255,255,255,0.8)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  skipText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  primary: { minWidth: 120, height: 52, borderRadius: 26, backgroundColor: ART.yellow, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  wide: { alignSelf: 'stretch' },
  primaryText: { color: ART.ink, fontSize: 16, fontWeight: '700' },
});
