import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop, SvgXml } from 'react-native-svg';

import { logoSvg } from '@/art/logo';
import { useStore } from '@/data/store';
import { type Token, useTheme } from '@/theme';
import { T } from '@/ui';

import { EASE, launch } from './Motion';

// [tile token, w, h, centre x, centre y, rotation, alpha, drift dx, dy, drot] on a 402 × 874 frame
const STREAKS: [Token, number, number, number, number, number, number, number, number, number][] = [
  ['tile/blue/core', 420, 120, 40, 150, -34, 0.95, 26, 18, 4], ['tile/blue/mid', 260, 64, -10, 300, -22, 0.7, 18, -14, -3],
  ['tile/pink/core', 420, 110, 400, 360, 62, 0.9, -22, 26, -5], ['tile/pink/mid', 220, 56, 360, 180, 48, 0.6, -16, 12, 4],
  ['tile/orange/core', 440, 130, 360, 760, -30, 0.9, -24, -20, 5], ['tile/green/mid', 320, 90, 20, 740, 28, 0.75, 22, -18, -4],
];

function Streak({ s, i, sx, sy }: { s: (typeof STREAKS)[number]; i: number; sx: number; sy: number }) {
  const { c, dark } = useTheme();
  const reduce = useStore(st => st.settings.reduceMotion);
  const [tok, w, h, cx, cy, rot, a, dx, dy, dr] = s;
  const p = useSharedValue(0);
  useEffect(() => {
    if (!reduce) p.set(withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }), -1, true));
  }, [p, reduce]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * dx }, { translateY: p.value * dy }, { rotate: `${rot + p.value * dr}deg` }], opacity: 1 - p.value * 0.18 }));
  const W = w * 1.5, H = h * 2.2; // room for the soft falloff that stands in for the blur
  return (
    <Animated.View style={[{ position: 'absolute', left: cx * sx - W / 2, top: cy * sy - H / 2, width: W, height: H }, st]}>
      <Svg width={W} height={H}>
        <Defs>
          <RadialGradient id={`st${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset={0} stopColor={c[tok]} stopOpacity={a * (dark ? 1 : 0.8)} />
            <Stop offset={0.42} stopColor={c[tok]} stopOpacity={a * 0.72 * (dark ? 1 : 0.8)} />
            <Stop offset={1} stopColor={c[tok]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={W / 2} cy={H / 2} rx={W / 2} ry={H / 2} fill={`url(#st${i})`} />
      </Svg>
    </Animated.View>
  );
}

export function Streaks() {
  const { width, height } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {STREAKS.map((s, i) => <Streak key={i} s={s} i={i} sx={width / 402} sy={height / 874} />)}
    </View>
  );
}

/**
 * Splash (~2.6 s, ~1.7 s on later launches): colour ribbons drift in, "cold" sharpens out of
 * the grey, "start" slides home, the tagline settles, then the whole frame eases up and dissolves
 * into the app underneath, so there is no hard cut.
 */
export function Splash({ onDone, quick }: { onDone: () => void; quick?: boolean }) {
  const { c, dark } = useTheme();
  const k = quick ? 0.65 : 1;
  const cold = useSharedValue(0), start = useSharedValue(0), tag = useSharedValue(0), out = useSharedValue(0), ribbons = useSharedValue(0);
  useEffect(() => {
    launch.introDone = true;
    ribbons.set(withTiming(1, { duration: 900 * k, easing: EASE }));
    cold.set(withDelay(250 * k, withTiming(1, { duration: 700 * k, easing: EASE })));
    start.set(withDelay(650 * k, withTiming(1, { duration: 650 * k, easing: EASE })));
    tag.set(withDelay(1050 * k, withTiming(1, { duration: 600 * k, easing: EASE })));
    out.set(withDelay(2000 * k, withTiming(1, { duration: 600 * k, easing: EASE }, f => { if (f) runOnJS(onDone)(); })));
  }, [cold, start, tag, out, ribbons, onDone, k]);
  const coldSt = useAnimatedStyle(() => ({ opacity: cold.value, transform: [{ translateY: 14 * (1 - cold.value) }, { scale: 1.06 - 0.06 * cold.value }] }));
  const startSt = useAnimatedStyle(() => ({ opacity: start.value, transform: [{ translateX: 22 * (1 - start.value) }] }));
  const tagSt = useAnimatedStyle(() => ({ opacity: tag.value, transform: [{ translateY: 8 * (1 - tag.value) }] }));
  const frame = useAnimatedStyle(() => ({ opacity: 1 - out.value, transform: [{ scale: 1 + 0.05 * out.value }] }));
  const rib = useAnimatedStyle(() => ({ opacity: ribbons.value, transform: [{ scale: 1.15 - 0.15 * ribbons.value }] }));
  const coldCol = dark ? c['grad/cold'] : c['text/tertiary'];
  return (
    <Animated.View style={[{ flex: 1, backgroundColor: c['bg/base'], alignItems: 'center', justifyContent: 'center' }, frame]}>
      <Animated.View style={[StyleSheet.absoluteFill, rib]}><Streaks /></Animated.View>
      <View style={{ flexDirection: 'row' }}>
        <Animated.View style={coldSt}><SvgXml xml={logoSvg('cold', coldCol)} width={157} height={60} /></Animated.View>
        <Animated.View style={startSt}><SvgXml xml={logoSvg('start', c['text/primary'])} width={165.5} height={60} /></Animated.View>
      </View>
      <Animated.View style={[{ marginTop: 18 }, tagSt]}>
        <T v="Body/L" c="text/secondary" align="center">Start cold. Finish warm.</T>
      </Animated.View>
    </Animated.View>
  );
}
