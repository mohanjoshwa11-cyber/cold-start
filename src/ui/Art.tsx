import { memo, useEffect, useMemo } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { badgeSvg } from '@/art/badges';
import { boot as bootSvg, bot as botSvg, CAST, COL } from '@/art/bots';
import { dotPath } from '@/art/dots';
import type { BotColor, BotShape } from '@/data/types';
import { useStore } from '@/data/store';
import { type Token, useTheme } from '@/theme';

export const botHex = (color: BotColor | string, dark: boolean) =>
  color === 'theme' ? (dark ? COL.white : COL.ink) : (COL as Record<string, string>)[color] || color;

/** A bot in a pose from the kit (Boot is ink on light, snow on dark; on tiles every bot is white). */
export const Bot = memo(function Bot({ pose = 'idle', size = 80, tile, float = true, color, expr, shape }: { pose?: string; size?: number; tile?: boolean; float?: boolean; color?: string; expr?: string; shape?: BotShape }) {
  const { dark } = useTheme();
  const reduce = useStore(s => s.settings.reduceMotion);
  const xml = useMemo(() => {
    if (shape) {
      const def = CAST[shape].color;
      const col = tile ? '#FFFFFF' : color ? botHex(color, dark) : botHex(def, dark);
      return botSvg(shape, { color: col, expr: expr || 'open', size, shadow: !tile, shadowA: dark ? 0 : 0.08 });
    }
    const key = poseCast(pose);
    const themed = CAST[key].color === 'theme';
    const col = tile ? '#FFFFFF' : color || (themed ? (dark ? COL.white : COL.ink) : undefined);
    return bootSvg(pose, { color: col, size, shadow: !tile, shadowA: dark ? 0 : 0.08, over: expr ? { eyes: expr } : undefined });
  }, [pose, size, tile, dark, color, expr, shape]);

  const y = useSharedValue(0);
  useEffect(() => {
    if (!float || reduce) return;
    // floats up 8 pt (scaled) and settles, 1.6 s each way
    y.value = withRepeat(withSequence(withTiming(-size * 0.05, { duration: 1600, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1600, easing: Easing.inOut(Easing.quad) })), -1);
  }, [float, reduce, size, y]);
  const st = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={[{ width: size, height: size }, st]}>
      <SvgXml xml={xml} width={size} height={size} />
    </Animated.View>
  );
});

import { PO } from '@/art/bots';
const poseCast = (pose: string): keyof typeof CAST => ((PO as unknown as Record<string, string[]>)[pose] || PO.idle)[0] as keyof typeof CAST;

/** Dot-matrix numerals (h = cap height). */
export const Dots = memo(function Dots({ value, h = 48, c = 'text/primary' }: { value: string; h?: number; c?: Token | string }) {
  const { col } = useTheme();
  const xml = useMemo(() => {
    const p = dotPath(value, h);
    return { xml: `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}" fill="none"><path d="${p.d}" fill="${col(c)}"/></svg>`, w: p.w, h: p.h };
  }, [value, h, c, col]);
  return <SvgXml xml={xml.xml} width={xml.w} height={xml.h} />;
});

export const Badge = memo(function Badge({ k, size = 72, id }: { k: string; size?: number; id?: string }) {
  const { dark } = useTheme();
  const xml = useMemo(() => badgeSvg(k, size, { light: !dark, id: id || String(size) }), [k, size, dark, id]);
  return <SvgXml xml={xml} width={size} height={size} />;
});
