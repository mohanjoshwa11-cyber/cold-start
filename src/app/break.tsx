import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useStore } from '@/data/store';
import { pad } from '@/data/time';
import { type Token, useTheme } from '@/theme';
import { Bot, Button, Dots, Row, Screen, Spacer, T, successH } from '@/ui';

const BLOBS: [Token, number, number, number][] = [['tile/blue/mid', 420, 0.1, 0.18], ['tile/green/mid', 380, 0.75, 0.42], ['tile/pink/mid', 360, 0.2, 0.78]];

/** Slow liquid backdrop: three soft blobs drift, never flash; under 30% opacity so the eyes can rest. */
function Liquid() {
  const { c, dark } = useTheme();
  const { width, height } = useWindowDimensions();
  const reduce = useStore(s => s.settings.reduceMotion);
  const p = useSharedValue(0);
  useEffect(() => { if (!reduce) p.value = withRepeat(withTiming(3, { duration: 4800 * 3, easing: Easing.inOut(Easing.sin) }), -1, true); }, [p, reduce]);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {BLOBS.map(([tok, d, x, y], i) => <Blob key={i} color={c[tok]} a={dark ? 0.27 : 0.3} d={d} x={x * width} y={y * height} i={i} p={p} />)}
    </View>
  );
}
function Blob({ color, a, d, x, y, i, p }: { color: string; a: number; d: number; x: number; y: number; i: number; p: { value: number } }) {
  const st = useAnimatedStyle(() => {
    const t = p.value + i;
    return { transform: [{ translateX: Math.sin(t * 1.3) * 60 }, { translateY: Math.cos(t * 0.9) * 50 }, { scale: 1 + Math.sin(t) * 0.12 }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d }, st]}>
      <Svg width={d} height={d}>
        <Defs>
          <RadialGradient id={`lb${i}`} cx="50%" cy="50%" r="50%">
            <Stop offset={0} stopColor={color} stopOpacity={a} />
            <Stop offset={0.42} stopColor={color} stopOpacity={a * 0.72} />
            <Stop offset={1} stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={d} height={d} fill={`url(#lb${i})`} />
      </Svg>
    </Animated.View>
  );
}

/** Breathing orb: in for 4 s, out for 6 s. */
function Orb({ label }: { label: string }) {
  const { c, dark } = useTheme();
  const reduce = useStore(s => s.settings.reduceMotion);
  const s = useSharedValue(0);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    if (!reduce) s.value = withRepeat(withSequence(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 6000, easing: Easing.inOut(Easing.sin) })), -1);
    let inn = true;
    const loop = () => { inn = !inn; setPhase(inn ? 'in' : 'out'); t = setTimeout(loop, inn ? 4000 : 6000); };
    let t = setTimeout(loop, 4000);
    return () => clearTimeout(t);
  }, [s, reduce]);
  const st = useAnimatedStyle(() => { const d = 152 + s.value * 88; return { width: d, height: d }; });
  return (
    <View style={{ alignItems: 'center', gap: 20 }}>
      <View style={{ width: 280, height: 280, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute', width: 264, height: 264, borderRadius: 999, borderWidth: 1, borderColor: c['line/subtle'] }} />
        <Animated.View style={[{ borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: c['surface/glass'], borderWidth: 1.5, borderColor: dark ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.8)' }, st]}>
          <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
            <Defs>
              <RadialGradient id="ob1" cx="30%" cy="25%" r="60%"><Stop offset={0} stopColor={c['tile/blue/mid']} stopOpacity={0.3} /><Stop offset={1} stopColor={c['tile/blue/mid']} stopOpacity={0} /></RadialGradient>
              <RadialGradient id="ob2" cx="80%" cy="85%" r="55%"><Stop offset={0} stopColor={c['tile/green/mid']} stopOpacity={0.22} /><Stop offset={1} stopColor={c['tile/green/mid']} stopOpacity={0} /></RadialGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#ob1)" />
            <Rect width="100%" height="100%" fill="url(#ob2)" />
          </Svg>
          <Dots value={label} h={30} />
        </Animated.View>
      </View>
      <T v="Title/M" c="text/secondary">{phase === 'in' ? 'Breathe in' : 'Breathe out'}</T>
    </View>
  );
}

export default function Break() {
  const { c } = useTheme();
  const len = useStore(s => s.settings.breakLength);
  const [start] = useState(Date.now());
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick(x => x + 1), 1000); return () => clearInterval(id); }, []);
  const left = Math.max(0, len * 60 - Math.round((Date.now() - start) / 1000));
  useEffect(() => { if (left === 0) successH(); }, [left]);
  const back = () => {
    useStore.getState().logBreak(Math.round((Date.now() - start) / 60000));
    if (useStore.getState().focus) useStore.getState().resumeFocus();
    router.back();
  };
  return (
    <Screen center gap={18} backdrop={<Liquid />} bottom={<Button label={left ? 'Back to focus' : 'Break done · back to focus'} variant="Ghost" full onPress={back} />}>
      <Spacer />
      <T v="Overline" c="text/tertiary">Break · {len} min</T>
      <Orb label={`${Math.floor(left / 60)}:${pad(left % 60)}`} />
      <Spacer />
      <Row gap={10} style={{ alignSelf: 'stretch', paddingVertical: 10, paddingLeft: 6, paddingRight: 14, borderRadius: 28, backgroundColor: c['surface/glass'], borderWidth: 1, borderColor: c['line/subtle'] }}>
        <Bot pose="rest" size={40} float={false} />
        <View style={{ flex: 1, gap: 2 }}>
          <T v="Label/M">Look 20 feet away</T>
          <T v="Body/S" c="text/secondary">for 20 seconds. Let your eyes go soft.</T>
        </View>
      </Row>
    </Screen>
  );
}
