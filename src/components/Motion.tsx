import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { create } from 'zustand';

import { useStore } from '@/data/store';
import { type TileFam, useTheme } from '@/theme';
import { T, TileBg } from '@/ui';

import { Ring } from './Ring';

/**
 * App-wide motion. Everything runs on the UI thread (Reanimated), with one easing family:
 * a soft "emphasised" curve for movement and a critically damped spring for size changes.
 *
 * - zoom: a card grows from where it sits to fill the screen, then the next screen fades in under it.
 * - bloom: the tile colour blooms out of a point (the button you pressed), shows the result, then hands over.
 */
export const EASE = Easing.bezier(0.2, 0, 0, 1);
/** The intro plays once per launch; the first-run splash counts as it. */
export const launch = { introDone: false };
const SPRING = { damping: 30, stiffness: 240, mass: 1, overshootClamping: true };

export type Rect = { x: number; y: number; w: number; h: number };
type Zoom = { kind: 'zoom'; from: Rect; fam: TileFam; radius?: number; onCovered: () => void };
type Bloom = { kind: 'bloom'; at?: { x: number; y: number }; fam?: TileFam; label?: string; sub?: string; onCovered: () => void };
type Fx = (Zoom | Bloom) & { id: number };

export const useFx = create<{ fx: Fx | null }>(() => ({ fx: null }));
let nextId = 1;
const reduced = () => useStore.getState().settings.reduceMotion;

/** Grow a card into the next screen. */
export function zoomFrom(from: Rect, fam: TileFam, onCovered: () => void, radius = 32) {
  if (reduced()) return onCovered();
  useFx.setState({ fx: { kind: 'zoom', from, fam, radius, onCovered, id: nextId++ } });
}
/** Bloom the tile colour out of a point, show a result, then hand over. */
export function bloom(o: Omit<Bloom, 'kind'>) {
  if (reduced()) return o.onCovered();
  useFx.setState({ fx: { kind: 'bloom', ...o, id: nextId++ } });
}
const clear = () => useFx.setState({ fx: null });

function ZoomLayer({ o }: { o: Zoom }) {
  const { width: W, height: H } = useWindowDimensions();
  const p = useSharedValue(0);
  const out = useSharedValue(1);
  useEffect(() => {
    const done = () => { o.onCovered(); out.set(withDelay(140, withTiming(0, { duration: 320, easing: EASE }, f => { if (f) runOnJS(clear)(); }))); };
    p.set(withSpring(1, SPRING, f => { if (f) runOnJS(done)(); }));
  }, [o, p, out]);
  const st = useAnimatedStyle(() => ({
    position: 'absolute',
    left: interpolate(p.value, [0, 1], [o.from.x, 0]),
    top: interpolate(p.value, [0, 1], [o.from.y, 0]),
    width: interpolate(p.value, [0, 1], [o.from.w, W]),
    height: interpolate(p.value, [0, 1], [o.from.h, H]),
    borderRadius: interpolate(p.value, [0, 1], [o.radius ?? 32, 0]),
    overflow: 'hidden',
    opacity: out.value,
  }));
  return (
    <Animated.View style={st} pointerEvents="auto">
      <TileBg fam={o.fam} radius={0} />
    </Animated.View>
  );
}

function BloomLayer({ o }: { o: Bloom }) {
  const { width: W, height: H } = useWindowDimensions();
  const at = o.at ?? { x: W / 2, y: H - 140 };
  const D = 2 * Math.hypot(Math.max(at.x, W - at.x), Math.max(at.y, H - at.y));
  const p = useSharedValue(0);
  const label = useSharedValue(0);
  const out = useSharedValue(1);
  useEffect(() => {
    const handOver = () => { o.onCovered(); out.set(withTiming(0, { duration: 380, easing: EASE }, f => { if (f) runOnJS(clear)(); })); };
    p.set(withTiming(1, { duration: 620, easing: EASE }));
    label.set(withDelay(360, withTiming(1, { duration: 520, easing: EASE }, f => { if (f) runOnJS(handOver)(); })));
  }, [o, p, label, out]);
  const circle = useAnimatedStyle(() => ({ transform: [{ scale: p.value }] }));
  const wrap = useAnimatedStyle(() => ({ opacity: out.value }));
  const text = useAnimatedStyle(() => ({ opacity: label.value, transform: [{ translateY: 16 * (1 - label.value) }, { scale: 0.94 + 0.06 * label.value }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, wrap]} pointerEvents="auto">
      <Animated.View style={[{ position: 'absolute', left: at.x - D / 2, top: at.y - D / 2, width: D, height: D, borderRadius: D / 2, overflow: 'hidden' }, circle]}>
        <TileBg fam={o.fam ?? 'orange'} radius={D / 2} />
      </Animated.View>
      {o.label ? (
        <Animated.View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', gap: 6 }, text]}>
          <T v="Display/Hero" c="text/on-tile">{o.label}</T>
          {o.sub ? <T v="Heading/H3" c="text/on-tile-2">{o.sub}</T> : null}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

/** Mount once at the root, above the navigator. */
export function FxLayer() {
  const fx = useFx(s => s.fx);
  if (!fx) return null;
  return fx.kind === 'zoom' ? <ZoomLayer key={fx.id} o={fx} /> : <BloomLayer key={fx.id} o={fx} />;
}

/** Loading: a short arc that sweeps round a quiet track, breathing slightly. */
export function Loader({ size = 56, label }: { size?: number; label?: string }) {
  const { c } = useTheme();
  const r = useSharedValue(0);
  const b = useSharedValue(0);
  useEffect(() => {
    r.set(withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1));
    b.set(withRepeat(withSequence(withTiming(1, { duration: 700, easing: EASE }), withTiming(0, { duration: 700, easing: EASE })), -1));
  }, [r, b]);
  const st = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 360}deg` }, { scale: 0.96 + 0.04 * b.value }] }));
  return (
    <View style={{ alignItems: 'center', gap: 14 }}>
      <Animated.View style={st}>
        <Ring size={size} progress={0.28} inner={0.86} color={c['tile/orange/core']} />
      </Animated.View>
      {label ? <T v="Label/M" c="text/secondary">{label}</T> : null}
    </View>
  );
}
