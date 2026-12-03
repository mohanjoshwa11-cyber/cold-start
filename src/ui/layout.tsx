import { router } from 'expo-router';
import { Children, isValidElement, useEffect } from 'react';
import { ScrollView, View, type ViewStyle } from 'react-native';
import Animated, { Easing, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { shadow, softShadow, type TileFam, type Token, useTheme } from '@/theme';

import { IconBtn } from './controls';
import { Icon } from './Icon';
import { Press } from './Press';
import { T } from './Text';
import { TileBg } from './Tile';

type ScreenProps = { children: React.ReactNode; scroll?: boolean; bottom?: React.ReactNode; gap?: number; pad?: number; center?: boolean; backdrop?: React.ReactNode; bg?: Token | string; style?: ViewStyle; header?: React.ReactNode };

const RISE = Easing.bezier(0.2, 0, 0, 1);
/** Scrolling screens build in: each block rises 25 pt and fades in, 40 ms after the one above. */
function Stagger({ children }: { children: React.ReactNode }) {
  let i = 0;
  return Children.map(children, ch => {
    if (!isValidElement(ch)) return ch;
    const d = Math.min(i++, 9) * 40;
    return <Animated.View key={ch.key ?? undefined} entering={FadeInDown.duration(520).delay(d).easing(RISE)}>{ch}</Animated.View>;
  });
}

/** A screen: flat grey canvas (colour lives in the tiles, never in the background), 20-pt sides. */
export function Screen({ children, scroll, bottom, gap = 20, pad = 20, center, backdrop, bg = 'bg/base', style, header }: ScreenProps) {
  const { col } = useTheme();
  const ins = useSafeAreaInsets();
  const body: ViewStyle = { paddingHorizontal: pad, paddingTop: 8, gap, ...(center ? { flexGrow: 1, alignItems: 'center', justifyContent: 'center' } : {}), ...style };
  return (
    <View style={{ flex: 1, backgroundColor: col(bg), paddingTop: ins.top }}>
      {backdrop}
      {header ? <View style={{ paddingHorizontal: pad, paddingTop: 8 }}>{header}</View> : null}
      {scroll ? (
        <ScrollView contentContainerStyle={[body, { paddingBottom: bottom ? 24 : ins.bottom + 24 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Stagger>{children}</Stagger>
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, body, { paddingBottom: bottom ? 8 : ins.bottom + 8 }]}>{children}</View>
      )}
      {bottom ? <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: Math.max(ins.bottom, 12) }}>{bottom}</View> : null}
    </View>
  );
}

export function NavBar({ title, right, onBack }: { title?: string; right?: React.ReactNode; onBack?: () => void }) {
  return (
    <View style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconBtn icon="chevron-left" onPress={onBack || (() => (router.canGoBack() ? router.back() : router.replace('/')))} />
      <T v="Title/M" numberOfLines={1} style={{ flex: 1, textAlign: 'center', marginHorizontal: 8 }}>{title || ''}</T>
      {right || <View style={{ width: 44, height: 44 }} />}
    </View>
  );
}

export function Row({ children, gap = 0, between, align = 'center', style, wrap }: { children: React.ReactNode; gap?: number; between?: boolean; align?: ViewStyle['alignItems']; style?: ViewStyle; wrap?: boolean }) {
  return <View style={[{ flexDirection: 'row', alignItems: align, gap, justifyContent: between ? 'space-between' : undefined, flexWrap: wrap ? 'wrap' : undefined }, style]}>{children}</View>;
}
export const Col = ({ children, gap = 0, style, center }: { children: React.ReactNode; gap?: number; style?: ViewStyle; center?: boolean }) => (
  <View style={[{ gap, alignItems: center ? 'center' : undefined }, style]}>{children}</View>
);
export const Spacer = () => <View style={{ flex: 1 }} />;

/** A soft card: card fill with a whisper of shadow (light) or a hairline (dark). With `tile`, a vivid tile with white text. */
export function Panel({ children, pad = 18, gap = 12, r = 28, tile, style, onPress }: { children: React.ReactNode; pad?: number | [number, number]; gap?: number; r?: number; tile?: TileFam; style?: ViewStyle; onPress?: () => void }) {
  const { c, dark } = useTheme();
  const [py, px] = Array.isArray(pad) ? pad : [pad, pad];
  const st: ViewStyle[] = [
    { paddingVertical: py, paddingHorizontal: px, gap, borderRadius: r, backgroundColor: c['card/fill'] },
    dark && !tile ? { borderWidth: 1, borderColor: c['card/stroke'] } : {},
    tile ? shadow(dark, dark ? 0.45 : 0.12, 12, 28) : dark ? {} : shadow(false, 0.04, 4, 16),
    style || {},
  ];
  const inner = (
    <>
      {tile ? <TileBg fam={tile} radius={r} /> : null}
      {children}
    </>
  );
  if (onPress) return <Press onPress={onPress} style={st} scaleTo={0.985}>{inner}</Press>;
  return <View style={st}>{inner}</View>;
}

export function Stat({ value, label, tile, big }: { value: string; label: string; tile?: TileFam; big?: boolean }) {
  const { c, dark } = useTheme();
  return (
    <View style={[{ flex: 1, padding: 16, gap: 4, borderRadius: 24, backgroundColor: c['card/fill'] }, dark && !tile ? { borderWidth: 1, borderColor: c['card/stroke'] } : null, tile ? shadow(dark, dark ? 0.4 : 0.1, 8, 20) : dark ? null : shadow(false, 0.04, 4, 16)]}>
      {tile ? <TileBg fam={tile} radius={24} /> : null}
      <T v={big ? 'Numeric/L' : 'Numeric/M'} c={tile ? 'text/on-tile' : 'text/primary'} numberOfLines={1} adjustsFontSizeToFit>{value}</T>
      <T v="Body/S" c={tile ? 'text/on-tile-2' : 'text/tertiary'} numberOfLines={1}>{label}</T>
    </View>
  );
}

export function SecHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <Row between style={{ minHeight: 24 }}>
      <T v="Label/M" c="text/secondary">{title}</T>
      {action ? <T v="Label/M" c="accent/text" onPress={onAction} suppressHighlighting>{action}</T> : null}
    </Row>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: 1, backgroundColor: c['line/subtle'] }} />;
}

export function IconTile({ icon, fam, size = 40 }: { icon: string; fam?: TileFam; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: fam ? c[`tile/${fam}/core` as Token] : c['accent/soft'] }}>
      <Icon name={icon} size={size / 2} c={fam ? 'text/on-tile' : 'text/primary'} />
    </View>
  );
}

export function ListRow({ icon, fam, title, sub, right, chev, h = 60, onPress }: { icon?: string; fam?: TileFam; title: string; sub?: string; right?: React.ReactNode | string; chev?: boolean; h?: number; onPress?: () => void }) {
  const content = (
    <>
      {icon ? <IconTile icon={icon} fam={fam} /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="Body/L" numberOfLines={1}>{title}</T>
        {sub ? <T v="Body/S" c="text/tertiary" numberOfLines={2}>{sub}</T> : null}
      </View>
      {typeof right === 'string' ? <T v="Label/M" c="text/secondary">{right}</T> : right}
      {chev ? <Icon name="chevron-right" size={18} c="text/tertiary" /> : null}
    </>
  );
  const st: ViewStyle = { minHeight: h, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 };
  return onPress ? <Press onPress={onPress} style={st} scaleTo={0.99}>{content}</Press> : <View style={st}>{content}</View>;
}

/** Progress ticks, the brand's progress language: ink ticks, the current one orange; white on tiles. */
export function Ticks({ n, done, h = 20, tw = 4, tile, gap }: { n: number; done: number; h?: number; tw?: number; tile?: boolean; gap?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: gap == null ? 'space-between' : undefined, gap, height: h }}>
      {Array.from({ length: n }, (_, i) => {
        const on = i < done, major = i % 5 === 0, cur = i === done - 1;
        const color = tile ? '#FFFFFF' : on ? (cur ? c['tile/orange/core'] : c['tick/on']) : c['line/tick'];
        return <View key={i} style={{ width: tw, height: major || tw > 8 ? h : Math.round(h * 0.6), borderRadius: 1, backgroundColor: color, opacity: tile ? (on ? (cur ? 1 : 0.85) : 0.3) : 1 }} />;
      })}
    </View>
  );
}

/** Live dot: lime core with a soft pulse */
export function LiveDot({ size = 8 }: { size?: number }) {
  const { c } = useTheme();
  const p = useSharedValue(0);
  useEffect(() => { p.set(withRepeat(withTiming(1, { duration: 1400, easing: Easing.out(Easing.quad) }), -1)); }, [p]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - p.value), transform: [{ scale: 1 + p.value * 1.6 }] }));
  return (
    <View style={{ width: size, height: size }}>
      <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: 999, backgroundColor: c['accent/lime'] }, ring]} />
      <View style={{ width: size, height: size, borderRadius: 999, backgroundColor: c['accent/lime'] }} />
    </View>
  );
}

export function Bar({ frac, fam = 'orange', tile, h = 6 }: { frac: number; fam?: TileFam; tile?: boolean; h?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ height: h, borderRadius: h / 2, backgroundColor: tile ? 'rgba(255,255,255,0.3)' : c['line/subtle'], overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(2, Math.min(1, frac) * 100)}%`, height: h, borderRadius: h / 2, backgroundColor: tile ? '#FFFFFF' : c[`tile/${fam}/core` as Token] }} />
    </View>
  );
}

export function Pager({ n, on }: { n: number; on: number }) {
  const { c } = useTheme();
  return (
    <Row gap={6}>
      {Array.from({ length: n }, (_, i) => <View key={i} style={{ width: i === on ? 24 : 6, height: 6, borderRadius: 3, backgroundColor: i === on ? c['accent/500'] : c['line/strong'] }} />)}
    </Row>
  );
}

export function Handle() {
  const { c } = useTheme();
  return <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: c['line/strong'] }} />;
}

export function Breath({ children }: { children: React.ReactNode }) {
  const s = useSharedValue(0);
  useEffect(() => { s.set(withRepeat(withSequence(withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 6000, easing: Easing.inOut(Easing.sin) })), -1)); }, [s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: 0.8 + s.value * 0.25 }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}
export { softShadow };
