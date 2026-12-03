import { useEffect, useMemo } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { useStore } from '@/data/store';
import { type Token, useTheme } from '@/theme';

const COLS: Token[] = ['tile/green/mid', 'tile/pink/core', 'tile/orange/core', 'tile/blue/mid', 'accent/lime'];

function Bit({ b, cx, cy, p }: { b: { c: string; w: number; h: number; dx: number; dy: number; r: number; fall: number }; cx: number; cy: number; p: { value: number } }) {
  const st = useAnimatedStyle(() => {
    const v = p.value; // 0 → 1 burst, 1 → 2 fall
    const burst = Math.min(1, v), fall = Math.max(0, v - 1);
    return {
      opacity: v <= 0 ? 0 : 1 - fall,
      transform: [{ translateX: b.dx * burst }, { translateY: b.dy * burst + b.fall * fall }, { rotate: `${b.r * burst + 160 * fall}deg` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: cx - b.w / 2, top: cy, width: b.w, height: b.h, borderRadius: b.h === 6 ? 3 : 2, backgroundColor: b.c }, st]} />;
}

/** Plays once: bits burst out in 0.7 s (ease out), then drift down and fade in 1.6 s. */
export function Confetti({ top = 200 }: { top?: number }) {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const reduce = useStore(s => s.settings.reduceMotion);
  const p = useSharedValue(0);
  const bits = useMemo(() => {
    const seed = { s: 7 };
    const R = () => (seed.s = (seed.s * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 60 }, (_, i) => { const a = R() * Math.PI * 2, d = 90 + R() * 150; return { c: c[COLS[i % COLS.length]], w: i % 3 === 0 ? 6 : 10, h: i % 3 === 0 ? 6 : 4, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8, r: R() * 180, fall: 120 + R() * 120 }; });
  }, [c]);
  useEffect(() => { if (!reduce) p.set(withDelay(150, withSequence(withTiming(1, { duration: 700, easing: Easing.out(Easing.quad) }), withTiming(2, { duration: 1600, easing: Easing.in(Easing.quad) })))); }, [p, reduce]);
  if (reduce) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {bits.map((b, i) => <Bit key={i} b={b} cx={width / 2} cy={top} p={p} />)}
    </View>
  );
}
