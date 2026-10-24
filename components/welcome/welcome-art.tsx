import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

/*
 * Original illustrations for the welcome slides, drawn in Airgo's navy and yellow.
 * Each one sits in a 320 × 280 box; `active` replays its small animation when its slide is shown.
 */

export const ART = { navy: '#080891', deep: '#05055c', yellow: '#FFB619', amber: '#E79E00', cream: '#FFF6D6', ink: '#1B1B2E', green: '#1D9160' };
const { navy, deep, yellow, amber, cream, ink, green } = ART;

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** The soft yellow half-circle behind each picture. */
function Glow({ id }: { id: string }) {
  return (
    <>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={yellow} stopOpacity="0.95" />
          <Stop offset="1" stopColor={yellow} stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Path d="M50 178 A110 110 0 0 1 270 178 Z" fill={`url(#${id})`} />
    </>
  );
}

/** A friendly taxi seen from the front. */
function Car({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx="160" cy="254" rx="104" ry="8" fill="#000" opacity="0.22" />
      <Rect x="78" y="222" width="28" height="32" rx="7" fill={ink} />
      <Rect x="214" y="222" width="28" height="32" rx="7" fill={ink} />
      <Path d="M98 172 L118 116 Q122 106 134 106 L186 106 Q198 106 202 116 L222 172 Z" fill={yellow} />
      <Rect x="146" y="94" width="28" height="13" rx="4" fill={navy} />
      <Rect x="151" y="98" width="18" height="4" rx="2" fill={yellow} />
      <Path d="M112 168 L127 124 Q130 117 138 117 L182 117 Q190 117 193 124 L208 168 Z" fill={deep} />
      <Path d="M141 121 L128 162 L139 162 L152 121 Z" fill="#fff" opacity="0.16" />
      <Rect x="62" y="166" width="196" height="64" rx="20" fill={yellow} />
      <Rect x="88" y="148" width="18" height="11" rx="4" fill={amber} />
      <Rect x="214" y="148" width="18" height="11" rx="4" fill={amber} />
      <Ellipse cx="94" cy="188" rx="17" ry="11" fill={cream} stroke={amber} strokeWidth="3" />
      <Ellipse cx="226" cy="188" rx="17" ry="11" fill={cream} stroke={amber} strokeWidth="3" />
      <Rect x="122" y="192" width="76" height="20" rx="7" fill={ink} />
      <Path d="M130 199 H190 M130 205 H190" stroke="#34345a" strokeWidth="2.5" />
      <Rect x="68" y="216" width="184" height="13" rx="6.5" fill={amber} />
      <Rect x="136" y="217" width="48" height="11" rx="2.5" fill="#fff" />
      <SvgText x="160" y="225.5" fontSize="7.5" fontWeight="700" fill={navy} textAnchor="middle">AIRGO</SvgText>
    </G>
  );
}

/** A delivery moped with an Airgo box, seen from the side. */
function Moped({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  const wheel = (cx: number) => (
    <G>
      <Circle cx={cx} cy="226" r="25" fill={ink} />
      <Circle cx={cx} cy="226" r="11" fill="#C9CCD9" />
      <Circle cx={cx} cy="226" r="4" fill={ink} />
    </G>
  );
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      <Ellipse cx="164" cy="254" rx="96" ry="7" fill="#000" opacity="0.22" />
      <Rect x="190" y="118" width="64" height="54" rx="9" fill={navy} />
      <Rect x="190" y="139" width="64" height="9" fill={yellow} />
      <SvgText x="222" y="133" fontSize="9" fontWeight="700" fill="#fff" textAnchor="middle">AIRGO</SvgText>
      <Rect x="186" y="170" width="70" height="7" rx="3.5" fill={ink} />
      <Path d="M118 214 Q128 182 166 182 L214 182 Q242 182 246 210 L246 220 L118 220 Z" fill={yellow} />
      <Path d="M196 222 A30 30 0 0 1 252 214" fill="none" stroke={amber} strokeWidth="7" strokeLinecap="round" />
      <Rect x="126" y="210" width="76" height="11" rx="5" fill={amber} />
      <Rect x="166" y="170" width="54" height="13" rx="6.5" fill={ink} />
      <Path d="M110 226 L124 164 L138 164 L126 226 Z" fill={amber} />
      <Path d="M114 154 L146 150" stroke={ink} strokeWidth="7" strokeLinecap="round" />
      <Circle cx="118" cy="170" r="8" fill={cream} stroke={amber} strokeWidth="2.5" />
      {wheel(104)}
      {wheel(226)}
    </G>
  );
}

/** A small map with a route from the pickup (green) to the drop-off (yellow pin). */
function MapCard({ route }: { route: Animated.Value }) {
  return (
    <G>
      <Defs>
        <ClipPath id="map-card">
          <Rect x="44" y="64" width="232" height="186" rx="18" />
        </ClipPath>
      </Defs>
      <Rect x="44" y="64" width="232" height="186" rx="18" fill="#fff" />
      <G clipPath="url(#map-card)">
      <Path d="M44 120 H276 M44 196 H276 M110 64 V250 M206 64 V250 M44 84 L150 250" stroke="#E6E8F0" strokeWidth="9" />
      <Path d="M150 64 Q170 150 276 160" stroke="#EEF0F5" strokeWidth="6" fill="none" />
      <Rect x="122" y="132" width="30" height="22" rx="4" fill="#F1F2F7" />
      <Rect x="220" y="208" width="40" height="26" rx="4" fill="#F1F2F7" />
      <Rect x="60" y="208" width="34" height="28" rx="4" fill="#E8F5EE" />
      </G>
      <AnimatedPath
        d="M82 222 L82 196 L160 196 L160 120 L232 120 L232 98"
        fill="none" stroke={navy} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
        strokeDasharray="330" strokeDashoffset={route}
      />
      <Circle cx="82" cy="222" r="9" fill={green} stroke="#fff" strokeWidth="3" />
      <Path d="M232 100 C220 88 220 72 232 72 C244 72 244 88 232 100 Z" fill={yellow} stroke={amber} strokeWidth="2" />
      <Circle cx="232" cy="82" r="4" fill="#fff" />
    </G>
  );
}

/** A hotel or apartment block. */
function Building() {
  const windows = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      windows.push(<Rect key={`${row}-${col}`} x={110 + col * 30} y={124 + row * 26} width="18" height="15" rx="3" fill={(row + col) % 3 === 0 ? '#FFD978' : '#DCE0F7'} />);
    }
  }
  return (
    <G>
      <Ellipse cx="160" cy="254" rx="108" ry="7" fill="#000" opacity="0.22" />
      <Rect x="96" y="100" width="116" height="152" rx="8" fill="#fff" />
      <Rect x="96" y="100" width="116" height="14" rx="7" fill={navy} />
      {windows}
      <Rect x="140" y="226" width="28" height="26" rx="4" fill={navy} />
      <Circle cx="162" cy="240" r="2" fill={yellow} />
    </G>
  );
}

/** A navy shield with a yellow tick: money held safely. */
function Shield({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M0 -46 L36 -32 L36 0 Q36 32 0 48 Q-36 32 -36 0 L-36 -32 Z" fill={navy} stroke="#fff" strokeWidth="4" />
      <Path d="M-15 0 L-4 12 L18 -12" fill="none" stroke={yellow} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    </G>
  );
}

/** A parcel with tape. */
function Parcel({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Rect x="-22" y="-20" width="44" height="40" rx="5" fill="#D9A15B" />
      <Rect x="-5" y="-20" width="10" height="40" fill="#F3D9A8" />
      <Path d="M-22 -8 H22" stroke="#C48A45" strokeWidth="2" />
    </G>
  );
}

/** Slowly bobs its content up and down. */
function useFloat() {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(value, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(value, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [value]);
  return value.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });
}

/** Plays from 0 to 1 each time the slide becomes active. */
function useEntrance(active: boolean, duration = 900, native = true) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    value.setValue(0);
    Animated.timing(value, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: native }).start();
  }, [active, duration, native, value]);
  return value;
}

/** A price or status bubble laid over a picture, popping in after `delay`. */
function Chip({ label, left, top, strong, delay, active }: { label: string; left: string; top: string; strong?: boolean; delay: number; active: boolean }) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { value.setValue(0); return; }
    value.setValue(0);
    Animated.sequence([
      Animated.delay(delay),
      Animated.spring(value, { toValue: 1, friction: 6, tension: 90, useNativeDriver: true }),
    ]).start();
  }, [active, delay, value]);
  return (
    <Animated.View style={[styles.chip, strong && styles.chipStrong, { left, top, opacity: value, transform: [{ scale: value }] } as never]}>
      <Text style={[styles.chipText, strong && styles.chipTextStrong]}>{label}</Text>
    </Animated.View>
  );
}

function Frame({ children, chips, active }: { children: React.ReactNode; chips?: Parameters<typeof Chip>[0][]; active: boolean }) {
  const float = useFloat();
  return (
    <View style={styles.frame}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: float }] }]}>
        <Svg width="100%" height="100%" viewBox="0 0 320 280">{children}</Svg>
      </Animated.View>
      {chips?.map((chip) => <Chip key={chip.label} {...chip} active={active} />)}
    </View>
  );
}

/* ---------- Customer app ---------- */

export function RideArt({ active }: { active: boolean }) {
  return (
    <Frame active={active} chips={[
      { label: '₦2,800', left: '4%', top: '14%', delay: 250, active },
      { label: '₦2,500 ✓', left: '58%', top: '8%', strong: true, delay: 550, active },
      { label: '₦3,000', left: '66%', top: '42%', delay: 850, active },
    ]}>
      <Glow id="glow-ride" />
      <Car />
    </Frame>
  );
}

export function SendArt({ active }: { active: boolean }) {
  return (
    <Frame active={active} chips={[{ label: 'Picked up', left: '6%', top: '14%', strong: true, delay: 400, active }]}>
      <Glow id="glow-send" />
      <Parcel x={68} y={150} />
      <Moped />
    </Frame>
  );
}

export function StayArt({ active }: { active: boolean }) {
  return (
    <Frame active={active} chips={[{ label: 'Paid safely', left: '54%', top: '10%', strong: true, delay: 450, active }]}>
      <Glow id="glow-stay" />
      <Building />
      <Shield x={236} y={200} />
    </Frame>
  );
}

/* ---------- Airgo Drive ---------- */

export function EarnArt({ active }: { active: boolean }) {
  return (
    <Frame active={active} chips={[
      { label: '+ ₦3,000', left: '6%', top: '12%', strong: true, delay: 300, active },
      { label: '+ ₦1,800', left: '60%', top: '20%', delay: 650, active },
    ]}>
      <Glow id="glow-earn" />
      <Car />
    </Frame>
  );
}

export function PriceArt({ active }: { active: boolean }) {
  const drawn = useEntrance(active, 1400, false);
  const route = drawn.interpolate({ inputRange: [0, 1], outputRange: [330, 0] });
  return (
    <Frame active={active} chips={[
      { label: 'New request · 3 km', left: '4%', top: '6%', delay: 200, active },
      { label: 'Your price ₦2,800', left: '32%', top: '80%', strong: true, delay: 900, active },
    ]}>
      <Glow id="glow-price" />
      <MapCard route={route as unknown as Animated.Value} />
    </Frame>
  );
}

export function PaidArt({ active }: { active: boolean }) {
  return (
    <Frame active={active} chips={[{ label: 'Paid to you · ₦2,800', left: '6%', top: '10%', strong: true, delay: 400, active }]}>
      <Glow id="glow-paid" />
      <Moped />
    </Frame>
  );
}

const styles = StyleSheet.create({
  frame: { width: '100%', aspectRatio: 320 / 280 },
  chip: { position: 'absolute', paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 4 },
  chipStrong: { backgroundColor: yellow },
  chipText: { color: navy, fontSize: 16, lineHeight: 20, fontWeight: '700' },
  chipTextStrong: { color: ink },
});
