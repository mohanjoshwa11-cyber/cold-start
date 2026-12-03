import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { create } from 'zustand';

import { useStore } from '@/data/store';
import { useTheme } from '@/theme';
import { T } from '@/ui';

/**
 * Liquid motion: one flat brand colour that behaves like ink.
 * - Blob: a wobbling mass with white specks, for the splash and loaders.
 * - Drain: a sheet that pours down over the screen with drips, holds, then falls away
 *   through the bottom like water down a drain. Used between success states.
 */

const TAU = Math.PI * 2;
const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const clamp = (t: number) => Math.max(0, Math.min(1, t));

/** Elapsed ms since mount (or since `key` changed), driven by requestAnimationFrame. */
export function useClock(running = true) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!running) return;
    let id = 0;
    const t0 = Date.now();
    const tick = () => { setT(Date.now() - t0); id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running]);
  return t;
}

/** Small seeded random so speckles and drips stay put between frames. */
function rng(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

function blobPath(cx: number, cy: number, R: number, t: number, wob = 1) {
  const n = 64;
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const r = R * (1 + wob * (0.055 * Math.sin(3 * a + t * 1.3) + 0.04 * Math.sin(5 * a - t * 0.9) + 0.025 * Math.sin(8 * a + t * 2.2)));
    d += `${i ? 'L' : 'M'}${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
  }
  return d + 'Z';
}

/** A wobbling ink blob with white specks and a few droplets breaking off its edge. */
export function Blob({ size, R, t, color, specks = 34, drops = 5, wob = 1, children }: {
  size: number; R: number; t: number; color: string; specks?: number; drops?: number; wob?: number; children?: React.ReactNode;
}) {
  const s = t / 1000;
  const c = size / 2;
  const seeds = useMemo(() => {
    const r = rng(7);
    return {
      specks: Array.from({ length: specks }, () => ({ a: r() * TAU, d: Math.sqrt(r()) * 0.82, z: 0.6 + r() * 1.8, w: 0.3 + r() * 0.8 })),
      drops: Array.from({ length: drops }, () => ({ a: r() * TAU, sp: (r() - 0.5) * 0.6, z: 0.05 + r() * 0.07, k: 1.08 + r() * 0.18 })),
    };
  }, [specks, drops]);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Path d={blobPath(c, c, R, s, wob)} fill={color} />
        {seeds.drops.map((d, i) => {
          const a = d.a + s * d.sp;
          const k = d.k + 0.05 * Math.sin(s * 1.7 + i);
          return <Circle key={'d' + i} cx={c + Math.cos(a) * R * k} cy={c + Math.sin(a) * R * k} r={R * d.z} fill={color} />;
        })}
        <G opacity={0.95}>
          {seeds.specks.map((p, i) => {
            const a = p.a + s * 0.15 * p.w;
            const dd = p.d + 0.03 * Math.sin(s * p.w + i);
            return <Circle key={'s' + i} cx={c + Math.cos(a) * R * dd} cy={c + Math.sin(a) * R * dd} r={p.z * (R / 120)} fill="#fff" />;
          })}
        </G>
      </Svg>
      {children ? <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>{children}</View> : null}
    </View>
  );
}

/** Loading: a small blob that breathes, with droplets circling it. */
export function LiquidLoader({ size = 96, label }: { size?: number; label?: string }) {
  const { c } = useTheme();
  const t = useClock();
  const R = size * 0.3 * (1 + 0.06 * Math.sin(t / 380));
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Blob size={size} R={R} t={t * 1.6} color={c['tile/orange/core']} specks={10} drops={4} wob={1.4} />
      {label ? <T v="Label/M" c="text/secondary">{label}</T> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------
// Drain transition

type DrainOpts = { label?: string; sub?: string; onCovered?: () => void; reveal?: boolean };
export const useFx = create<{ drain: (DrainOpts & { id: number }) | null }>(() => ({ drain: null }));
let nextId = 1;
/** Pour the liquid over the screen, run onCovered while it is fully covered, then drain it away. */
export function drain(o: DrainOpts = {}) {
  if (useStore.getState().settings.reduceMotion) { o.onCovered?.(); return; }
  useFx.setState({ drain: { ...o, id: nextId++ } });
}
/** Start fully covered and drain away: hands over from the splash. */
export const revealFromLiquid = () => drain({ reveal: true });

/** The liquid intro plays once per launch; the first-run splash counts as it. */
export const launch = { introDone: false };

const FILL = 650, FALL = 900;

function DrainSheet({ o, onEnd }: { o: DrainOpts & { id: number }; onEnd: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const { c } = useTheme();
  const t = useClock();
  const covered = useRef(false);
  const HOLD = o.label ? 950 : 280; // hold longer when there is a result to read
  const start = o.reveal ? FILL + HOLD : 0;
  const ms = t + start;
  const total = FILL + HOLD + FALL;

  const seed = useMemo(() => {
    const r = rng(o.id * 31 + 3);
    return {
      drips: Array.from({ length: 7 }, (_, i) => ({ x: ((i + 0.3 + r() * 0.5) / 7) * W, w: 8 + r() * 14, len: 30 + r() * 90, sp: 0.8 + r() * 0.6 })),
      drops: Array.from({ length: 14 }, () => ({ x: r() * W, r: 3 + r() * 7, lag: r() * 0.35, v: 0.8 + r() * 0.5 })),
      specks: Array.from({ length: 70 }, () => ({ x: r() * W, y: r(), z: 0.8 + r() * 2.2, w: r() })),
    };
  }, [o.id, W]);

  useEffect(() => {
    if (!covered.current && ms >= FILL) { covered.current = true; o.onCovered?.(); }
    if (ms >= total) onEnd();
  }, [ms, total, o, onEnd]);

  const s = ms / 1000;
  const fill = easeIn(clamp(ms / FILL));
  const fall = easeIn(clamp((ms - FILL - HOLD) / FALL));
  const lead = -0.2 * H + fill * 1.35 * H; // bottom edge pouring down
  const trail = -0.15 * H + fall * 1.5 * H; // top edge falling away

  const N = 40;
  let d = '';
  for (let i = 0; i <= N; i++) {
    const x = (i / N) * W;
    let y = trail + 10 * Math.sin(x / 47 + s * 3) + 6 * Math.sin(x / 19 - s * 2);
    for (const k of seed.drips) y -= fall * k.len * 0.7 * Math.exp(-(((x - k.x) / (k.w * 1.6)) ** 2));
    d += `${i ? 'L' : 'M'}${x.toFixed(1)},${Math.max(-40, y).toFixed(1)}`;
  }
  for (let i = N; i >= 0; i--) {
    const x = (i / N) * W;
    let y = lead + 14 * Math.sin(x / 53 - s * 3.4) + 7 * Math.sin(x / 23 + s * 2.6);
    for (const k of seed.drips) y += (fill < 1 ? 1 : 1 - fall) * k.len * Math.min(1, fill * k.sp * 1.4) * Math.exp(-(((x - k.x) / k.w) ** 2));
    d += `L${x.toFixed(1)},${Math.min(H * 2, y).toFixed(1)}`;
  }
  d += 'Z';

  const pop = clamp((ms - FILL) / 260);
  const fade = 1 - clamp((ms - FILL - HOLD) / 260);
  const col = c['tile/orange/core'];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="auto">
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Path d={d} fill={col} />
        {seed.drips.map((k, i) => {
          // a bead hanging from each drip tip while pouring
          const tip = lead + k.len * Math.min(1, fill * k.sp * 1.4) + 6;
          return fill < 1 ? <Circle key={'b' + i} cx={k.x} cy={tip} r={k.w * 0.55} fill={col} /> : null;
        })}
        {fall > 0 && seed.drops.map((p, i) => {
          const f = clamp((fall - p.lag) / (1 - p.lag));
          if (f <= 0) return null;
          const y = trail - 40 + f * f * H * 0.9 * p.v;
          return <Circle key={'p' + i} cx={p.x} cy={y} r={p.r * (1 - f * 0.5)} fill={col} />;
        })}
        <G>
          {seed.specks.map((p, i) => {
            const y = p.y * H + Math.sin(s * (0.6 + p.w) + i) * 6;
            if (y < trail + 12 || y > lead - 12) return null;
            return <Circle key={'s' + i} cx={p.x + Math.cos(s * p.w + i) * 4} cy={y} r={p.z} fill="#fff" opacity={0.9} />;
          })}
        </G>
      </Svg>
      {o.label ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', opacity: pop * fade, transform: [{ scale: 0.86 + 0.14 * easeOut(pop) }, { translateY: fall * H * 0.6 }] }]} pointerEvents="none">
          <T v="Display/XL" c="text/on-tile" style={{ fontSize: 96, lineHeight: 100, letterSpacing: -4 }}>{o.label}</T>
          {o.sub ? <T v="Heading/H3" c="text/on-tile-2">{o.sub}</T> : null}
        </View>
      ) : null}
    </View>
  );
}

/** Mount once at the root, above the navigator. */
export function FxLayer() {
  const o = useFx(s => s.drain);
  if (!o) return null;
  return <DrainSheet key={o.id} o={o} onEnd={() => useFx.setState({ drain: null })} />;
}
