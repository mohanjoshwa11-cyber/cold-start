import { useId } from 'react';
import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { TILE_AT, type TileFam, useTheme } from '@/theme';

type Bloom = { color: string; a: number; cx: number; cy: number; s: number };

/** The kit's vivid tile: an edge colour, a mid bloom and a hot core (radial, 3-stop). */
export function TileBg({ fam, at, s1 = 1.7, s2 = 1.0, radius = 0 }: { fam: TileFam; at?: [number, number]; s1?: number; s2?: number; radius?: number }) {
  const { c, dark } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [cx, cy] = at || TILE_AT[fam];
  const g = (k: 'core' | 'mid' | 'edge') => c[`tile/${fam}/${k}` as const];
  const blooms: Bloom[] = [];
  if (fam === 'green' && !dark) blooms.push({ color: '#E3C5A0', a: 0.8, cx: 0.85, cy: 0.1, s: 1.1 });
  if (fam === 'orange' && !dark) blooms.push({ color: '#C0C8CB', a: 0.9, cx: 0.08, cy: 0.1, s: 1.0 });
  blooms.push({ color: g('mid'), a: 1, cx, cy, s: s1 }, { color: g('core'), a: 1, cx, cy, s: s2 });
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          {blooms.map((b, i) => (
            <RadialGradient key={i} id={`${id}b${i}`} cx={b.cx} cy={b.cy} r={b.s / 2} fx={b.cx} fy={b.cy} gradientUnits="objectBoundingBox">
              <Stop offset={0} stopColor={b.color} stopOpacity={b.a} />
              <Stop offset={0.42} stopColor={b.color} stopOpacity={b.a * 0.72} />
              <Stop offset={1} stopColor={b.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        <Rect width="100%" height="100%" fill={g('edge')} />
        {blooms.map((_, i) => (
          <Rect key={i} width="100%" height="100%" fill={`url(#${id}b${i})`} />
        ))}
      </Svg>
    </View>
  );
}

/** A View with a tile background. */
export function Tile({ fam, radius = 32, style, children, at, s1, s2, ...rest }: ViewProps & { fam: TileFam; radius?: number; at?: [number, number]; s1?: number; s2?: number; style?: ViewStyle | ViewStyle[] }) {
  return (
    <View {...rest} style={[{ borderRadius: radius, overflow: 'hidden' }, style as ViewStyle]}>
      <TileBg fam={fam} radius={radius} at={at} s1={s1} s2={s2} />
      {children}
    </View>
  );
}

/** Amber → orange, the one warm accent (used for today, the current tick, rings) */
export function WarmFill({ radius = 999, angle = 45 }: { radius?: number; angle?: number }) {
  const { c } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const a = (angle * Math.PI) / 180;
  return (
    <View style={[StyleSheet.absoluteFill, { borderRadius: radius, overflow: 'hidden' }]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGrad id={id} a={a} from={c['tile/orange/mid']} to={c['tile/orange/core']} />
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

import { LinearGradient as SvgLinear } from 'react-native-svg';
function LinearGrad({ id, a, from, to }: { id: string; a: number; from: string; to: string }) {
  const x = Math.cos(a) / 2, y = Math.sin(a) / 2;
  return (
    <SvgLinear id={id} x1={0.5 - x} y1={0.5 - y} x2={0.5 + x} y2={0.5 + y}>
      <Stop offset={0} stopColor={from} />
      <Stop offset={1} stopColor={to} />
    </SvgLinear>
  );
}
