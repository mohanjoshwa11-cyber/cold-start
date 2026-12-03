import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop, SvgXml } from 'react-native-svg';

import { bot, COL } from '@/art/bots';
import { logoSvg } from '@/art/logo';
import { useStore } from '@/data/store';
import { type Token, useTheme } from '@/theme';
import { Bot, T } from '@/ui';

import { Blob, launch, revealFromLiquid, useClock } from './Liquid';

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

/**
 * Splash, liquid version (~3.2 s): an orange ink blob wells up in the middle with Boot inside,
 * the wordmark settles under it, then the ink floods the screen and drains away into the app.
 */
export function Splash({ onDone, quick }: { onDone: () => void; quick?: boolean }) {
  const { c, dark } = useTheme();
  const { width: W, height: H } = useWindowDimensions();
  const k = quick ? 0.62 : 1; // the every-launch version is shorter
  const t = useClock() / k;
  const cold = useSharedValue(0), start = useSharedValue(0), tag = useSharedValue(0);
  useEffect(() => {
    launch.introDone = true;
    cold.set(withDelay(900 * k, withTiming(1, { duration: 700 * k, easing: Easing.out(Easing.quad) })));
    start.set(withDelay(1300 * k, withSpring(1, { stiffness: 300, damping: 30 })));
    tag.set(withDelay(1800 * k, withTiming(1, { duration: 500 * k })));
    const t1 = setTimeout(() => { revealFromLiquid(); onDone(); }, 3200 * k);
    return () => clearTimeout(t1);
  }, [cold, start, tag, onDone, k]);
  const coldSt = useAnimatedStyle(() => ({ opacity: cold.value, transform: [{ translateY: 10 * (1 - cold.value) }] }));
  const startSt = useAnimatedStyle(() => ({ opacity: start.value, transform: [{ translateX: 28 * (1 - start.value) }] }));
  const tagSt = useAnimatedStyle(() => ({ opacity: tag.value }));

  // well up with a little overshoot, breathe, then flood the whole screen
  const R0 = 92;
  const up = Math.min(1, t / 800);
  const grow = up < 1 ? R0 * (1 - Math.pow(1 - up, 3)) * (1 + 0.12 * Math.sin(up * Math.PI)) : R0 * (1 + 0.03 * Math.sin((t - 800) / 300));
  const flood = Math.max(0, Math.min(1, (t - 2600) / 600));
  const big = Math.hypot(W, H);
  const R = grow + flood * flood * big;
  const size = Math.max(240, R * 2.6);
  const coldCol = dark ? c['grad/cold'] : c['text/tertiary'];
  return (
    <View style={{ flex: 1, backgroundColor: c['bg/base'], alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: H / 2 - 150 - size / 2, left: W / 2 - size / 2 }}>
        <Blob size={size} R={R} t={t * 1.2} color={c['tile/orange/core']} specks={flood > 0 ? 60 : 30}>
          <View style={{ opacity: Math.min(1, t / 500) * (1 - flood), transform: [{ scale: 0.6 + 0.4 * up }] }}>
            <Bot pose="hello" size={120} tile />
          </View>
        </Blob>
      </View>
      <View style={{ position: 'absolute', top: H / 2 + 10, alignItems: 'center', opacity: 1 - flood }}>
        <View style={{ flexDirection: 'row' }}>
          <Animated.View style={coldSt}><SvgXml xml={logoSvg('cold', coldCol)} width={125.6} height={48} /></Animated.View>
          <Animated.View style={startSt}><SvgXml xml={logoSvg('start', c['text/primary'])} width={132.4} height={48} /></Animated.View>
        </View>
        <Animated.View style={[{ marginTop: 18 }, tagSt]}>
          <T v="Body/L" c="text/secondary" align="center">Start cold. Finish warm.</T>
        </Animated.View>
      </View>
    </View>
  );
}
