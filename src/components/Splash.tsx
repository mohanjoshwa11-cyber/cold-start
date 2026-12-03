import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop, SvgXml } from 'react-native-svg';

import { bot, COL } from '@/art/bots';
import { logoSvg } from '@/art/logo';
import { useStore } from '@/data/store';
import { type Token, useTheme } from '@/theme';
import { Bot, T } from '@/ui';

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
    if (!reduce) p.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.inOut(Easing.quad) }), -1, true);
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

// Boot runs in place: six frames, 80 ms each. [squash, tilt, lift, dash lengths]
const RUN: [number, number, number, number[]][] = [
  [0.16, 4, 0, [36, 22, 28]], [-0.08, 10, 12, [44, 30, 20]], [-0.14, 12, 28, [30, 40, 26]],
  [-0.04, 8, 34, [24, 34, 38]], [0.02, 4, 20, [34, 24, 32]], [-0.06, 2, 6, [40, 28, 22]],
];
export function BootRun({ size = 200 }: { size?: number }) {
  const { dark, c } = useTheme();
  const [f, setF] = useState(0);
  const col = dark ? COL.white : COL.ink;
  const frames = useMemo(() => RUN.map(([sq, tilt], i) => bot('boot', { color: col, expr: i === 0 ? 'blink' : 'focus', squash: sq, tilt, shadow: false })), [col]);
  useEffect(() => { const id = setInterval(() => setF(x => (x + 1) % 6), 80); return () => clearInterval(id); }, []);
  const k = size / 200;
  const [, , lift, dl] = RUN[f];
  const dash = [c['tile/blue/core'], c['tile/pink/core'], c['tile/orange/core']];
  const sw = 80 * (1 - lift / 70);
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: 'absolute', left: (104 - sw / 2) * k, top: 182 * k, width: sw * k, height: 8 * k, borderRadius: 99, backgroundColor: dark ? '#fff' : '#000', opacity: (dark ? 0.1 : 0.12) * (1 - lift / 60) }} />
      {dl.map((L, j) => (
        <View key={j} style={{ position: 'absolute', left: (34 - L + (j % 2) * 8) * k, top: (96 + j * 18 - lift * 0.5) * k, width: L * k, height: 6 * k, borderRadius: 3, backgroundColor: dash[j], opacity: 0.9 - j * 0.15 }} />
      ))}
      <View style={{ position: 'absolute', left: 24 * k, top: (20 - lift) * k }}>
        <SvgXml xml={frames[f]} width={160 * k} height={160 * k} />
      </View>
    </View>
  );
}

/** Splash: streaks drift, Boot runs, “cold” un-blurs in cool grey, “start” slides in, Boot stops and winks, the tagline fades in. ~3 s. */
export function Splash({ onDone }: { onDone: () => void }) {
  const { c, dark } = useTheme();
  const [beat, setBeat] = useState(1);
  const cold = useSharedValue(0), start = useSharedValue(0), tag = useSharedValue(0), drop = useSharedValue(0);
  useEffect(() => {
    cold.value = withDelay(400, withTiming(1, { duration: 800, easing: Easing.out(Easing.quad) }));
    drop.value = withDelay(400, withTiming(1, { duration: 800 }));
    start.value = withDelay(1300, withSpring(1, { stiffness: 300, damping: 30 }));
    tag.value = withDelay(2100, withTiming(1, { duration: 500 }));
    const t1 = setTimeout(() => setBeat(4), 2100);
    const t2 = setTimeout(onDone, 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, [cold, start, tag, drop, onDone]);
  const coldSt = useAnimatedStyle(() => ({ opacity: cold.value, transform: [{ translateX: -24 * (1 - cold.value) }, { translateY: 12 * (1 - cold.value) }] }));
  const startSt = useAnimatedStyle(() => ({ opacity: start.value, transform: [{ translateX: 28 * (1 - start.value) }] }));
  const tagSt = useAnimatedStyle(() => ({ opacity: tag.value }));
  const bootSt = useAnimatedStyle(() => ({ transform: [{ translateY: 50 * drop.value }] }));
  const coldCol = dark ? c['grad/cold'] : c['text/tertiary'];
  return (
    <View style={{ flex: 1, backgroundColor: c['bg/base'], alignItems: 'center', justifyContent: 'center' }}>
      <Streaks />
      <View style={{ width: 362, height: 520 }}>
        <View style={{ position: 'absolute', top: 96, left: 52, flexDirection: 'row' }}>
          <Animated.View style={coldSt}><SvgXml xml={logoSvg('cold', coldCol)} width={125.6} height={48} /></Animated.View>
          <Animated.View style={startSt}><SvgXml xml={logoSvg('start', c['text/primary'])} width={132.4} height={48} /></Animated.View>
        </View>
        <Animated.View style={[{ position: 'absolute', top: 164, width: 362 }, tagSt]}>
          <T v="Body/L" c="text/secondary" align="center">Start cold. Finish warm.</T>
        </Animated.View>
        {beat < 4 ? (
          <Animated.View style={[{ position: 'absolute', left: 81, top: 150 }, bootSt]}><BootRun /></Animated.View>
        ) : (
          <View style={{ position: 'absolute', left: 101, top: 232 }}><Bot pose="hello" size={160} /></View>
        )}
      </View>
    </View>
  );
}
