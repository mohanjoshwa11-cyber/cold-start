import { memo, useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path, SvgXml } from 'react-native-svg';

import { badgeSvg } from '@/art/badges';
import { dotPath } from '@/art/dots';
import { type Token, useTheme } from '@/theme';

import { Icon } from './Icon';

/**
 * A clean mark: one line icon in a soft disc. On a tile it's white glass, elsewhere a quiet surface.
 * Replaces character art everywhere, so screens stay typographic and calm.
 */
export const Glyph = memo(function Glyph({ icon, size = 80, tile }: { icon: string; size?: number; tile?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: tile ? 'rgba(255,255,255,0.16)' : c['surface/raised'], borderWidth: 1, borderColor: tile ? 'rgba(255,255,255,0.32)' : c['card/stroke'] }}>
      <Icon name={icon} size={Math.round(size * 0.4)} c={tile ? 'text/on-tile' : 'text/primary'} sw={size >= 100 ? 1.25 : 1.5} />
    </View>
  );
});

/** Dot-matrix numerals (h = cap height). */
export const Dots = memo(function Dots({ value, h = 48, c = 'text/primary' }: { value: string; h?: number; c?: Token | string }) {
  const { col } = useTheme();
  const p = useMemo(() => dotPath(value, h), [value, h]);
  return (
    <View style={{ width: p.w, height: p.h }}>
      <Svg width={p.w} height={p.h} viewBox={`0 0 ${p.w} ${p.h}`}>
        <Path d={p.d} fill={col(c)} />
      </Svg>
    </View>
  );
});

export const Badge = memo(function Badge({ k, size = 72, id }: { k: string; size?: number; id?: string }) {
  const { dark } = useTheme();
  const xml = useMemo(() => badgeSvg(k, size, { light: !dark, id: id || String(size) }), [k, size, dark, id]);
  return <View style={{ width: size, height: size }}><SvgXml xml={xml} width={size} height={size} /></View>;
});
