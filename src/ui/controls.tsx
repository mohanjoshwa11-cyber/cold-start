import { useEffect } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { shadow, softShadow, type Token, useTheme } from '@/theme';

import { selectH } from './haptics';
import { Icon } from './Icon';
import { Press } from './Press';
import { T } from './Text';

type BtnProps = { label: string; variant?: 'Primary' | 'Secondary' | 'Ghost'; size?: 'L' | 'M'; icon?: string; onPress?: () => void; full?: boolean; style?: ViewStyle; disabled?: boolean };

/** Primary = solid ink (snow in dark) · Secondary = white pill with a soft shadow · Ghost = outline */
export function Button({ label, variant = 'Primary', size = 'L', icon, onPress, full, style, disabled }: BtnProps) {
  const { c, dark } = useTheme();
  const prim = variant === 'Primary';
  const H = size === 'L' ? 56 : 44;
  const ink: Token = prim ? 'cta/on' : 'text/primary';
  const bg = prim ? c['cta/fill'] : variant === 'Secondary' ? c['surface/raised'] : 'transparent';
  const fx = prim ? shadow(dark, dark ? 0.5 : 0.2, 10, 24) : variant === 'Secondary' ? softShadow(dark) : {};
  return (
    <Press
      onPress={onPress}
      disabled={disabled}
      style={[
        { height: H, paddingHorizontal: size === 'L' ? 24 : 18, borderRadius: 999, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.4 : 1 },
        variant === 'Ghost' ? { borderWidth: 1, borderColor: c['line/strong'] } : null,
        full ? { alignSelf: 'stretch' } : null,
        fx,
        style || null,
      ]}>
      {icon ? <Icon name={icon} size={size === 'L' ? 20 : 18} c={ink} /> : null}
      <T v={size === 'L' ? 'Title/M' : 'Label/M'} w={600} c={ink}>{label}</T>
    </Press>
  );
}

/** Icon button: glass, outline, accent or tile */
export function IconBtn({ icon, label, s = 44, st = 'glass', is, c: ic, onPress, style }: { icon?: string; label?: string; s?: number; st?: 'glass' | 'outline' | 'accent' | 'tile'; is?: number; c?: Token | string; onPress?: () => void; style?: ViewStyle }) {
  const { c, dark } = useTheme();
  const bg = st === 'accent' ? c['cta/fill'] : st === 'glass' ? (dark ? c['surface/glass'] : c['surface/raised']) : st === 'tile' ? c['surface/raised'] : 'transparent';
  const ink = st === 'accent' ? 'cta/on' : st === 'tile' ? '#161616' : ic || 'text/primary';
  const fx = st === 'accent' ? shadow(dark, dark ? 0.5 : 0.2, 10, 24) : st === 'glass' ? softShadow(dark) : st === 'tile' ? shadow(dark, 0.1, 4, 14) : {};
  return (
    <Press
      onPress={onPress}
      hitSlop={6}
      style={[{ width: s, height: s, borderRadius: 999, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, st === 'outline' ? { borderWidth: 1, borderColor: c['line/strong'] } : null, fx, style || null]}>
      {label ? <T v="Label/M" w={700} c={ink}>{label}</T> : <Icon name={icon!} size={is || (s >= 56 ? 24 : 20)} c={ink} />}
    </Press>
  );
}

/** Chip: lime when selected */
export function Chip({ label, on, onPress, icon }: { label: string; on?: boolean; onPress?: () => void; icon?: string }) {
  const { c, dark } = useTheme();
  return (
    <Press
      onPress={() => { selectH(); onPress?.(); }}
      haptic={false}
      style={[
        { height: 32, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? c['accent/lime'] : dark ? c['surface/glass'] : c['surface/raised'] },
        !on && dark ? { borderWidth: 1, borderColor: c['line/subtle'] } : null,
        !on && !dark ? shadow(false, 0.05, 2, 10) : null,
      ]}>
      {icon ? <Icon name={icon} size={14} c={on ? '#161616' : 'text/secondary'} /> : null}
      <T v="Label/S" c={on ? '#161616' : 'text/secondary'}>{label}</T>
    </Press>
  );
}

/** Toggle: the knob stretches to 32 pt as it leaves (0.12 s) and lands on a spring (0.25 s). Ink track when on. */
export function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const { c } = useTheme();
  const x = useSharedValue(on ? 20 : 0);
  const w = useSharedValue(24);
  useEffect(() => {
    w.value = withSequence(withTiming(32, { duration: 120 }), withSpring(24, { stiffness: 300, damping: 30 }));
    x.value = withSpring(on ? 20 : 0, { stiffness: 300, damping: 30 });
  }, [on, w, x]);
  const knob = useAnimatedStyle(() => ({ width: w.value, transform: [{ translateX: on ? x.value - (w.value - 24) : x.value }] }));
  return (
    <Pressable onPress={() => { selectH(); onChange(!on); }} hitSlop={8} accessibilityRole="switch" accessibilityState={{ checked: on }}>
      <View style={{ width: 52, height: 32, borderRadius: 999, padding: 4, backgroundColor: on ? c['cta/fill'] : c['surface/pressed'] }}>
        <Animated.View style={[{ height: 24, borderRadius: 999, backgroundColor: on ? c['cta/on'] : '#FFFFFF' }, shadow(true, 0.25, 2, 6), knob]} />
      </View>
    </Pressable>
  );
}

/** Segmented control: the thumb slides on a spring */
export function Segmented({ items, value, onChange, width }: { items: string[]; value: number; onChange: (i: number) => void; width?: number }) {
  const { c, dark } = useTheme();
  const x = useSharedValue(value);
  useEffect(() => { x.value = withSpring(value, { stiffness: 300, damping: 30 }); }, [value, x]);
  const n = items.length;
  const thumb = useAnimatedStyle(() => ({ left: `${(x.value / n) * 100}%` as const }));
  return (
    <View style={{ height: 40, borderRadius: 999, padding: 4, backgroundColor: c['accent/soft'], alignSelf: width ? 'center' : 'stretch', width }}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, width: `${100 / n}%`, borderRadius: 999, backgroundColor: dark ? c['surface/pressed'] : c['surface/raised'] }, shadow(dark, dark ? 0.3 : 0.08, 2, 8), thumb]} />
        {items.map((s, i) => (
          <Pressable key={s} onPress={() => { selectH(); onChange(i); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <T v="Label/M" c={i === value ? 'text/primary' : 'text/tertiary'}>{s}</T>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Pill({ label, on, icon, h = 32 }: { label: string; on?: boolean; icon?: string; h?: number }) {
  const { c, dark } = useTheme();
  return (
    <View style={[{ height: h, paddingHorizontal: on ? 10 : 14, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: on ? c['accent/lime'] : c['surface/raised'] }, on ? null : softShadow(dark)]}>
      {icon ? <Icon name={icon} size={14} c={on ? '#161616' : 'text/secondary'} /> : null}
      <T v="Label/S" c={on ? '#161616' : 'text/primary'}>{label}</T>
    </View>
  );
}
