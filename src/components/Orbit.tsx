import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useStore } from '@/data/store';
import { shadow, useTheme } from '@/theme';
import { Dots, Icon, T } from '@/ui';

import { Ring } from './Ring';

/** Streak orbit: progress arc to the next badge, three comets turning 120° / 6 s, 24 dots turning the other way, a glass core. */
export function Orbit({ S = 280, progress, count }: { S?: number; progress: number; count: number }) {
  const { c, dark } = useTheme();
  const reduce = useStore(s => s.settings.reduceMotion);
  const a = useSharedValue(0);
  useEffect(() => { if (!reduce) a.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.linear }), -1); }, [a, reduce]);
  const outer = useAnimatedStyle(() => ({ transform: [{ rotate: `${-120 * a.value}deg` }] }));
  const inner = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 * a.value}deg` }] }));
  const C = S / 2, R = (S - 8) / 2 - 1.5;
  const arc = (a0: number, a1: number) => `M ${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)} A ${R} ${R} 0 0 1 ${C + R * Math.cos(a1)} ${C + R * Math.sin(a1)}`;
  const ci = (S - 72) / 2;
  return (
    <View style={{ width: S, height: S, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute' }}><Ring size={S - 40} progress={progress} inner={0.95} animate /></View>
      <Animated.View style={[{ position: 'absolute', width: S, height: S }, outer]}>
        <Svg width={S} height={S}>
          <Defs>
            <LinearGradient id="cm" x1="0" y1="0" x2="1" y2="0">
              <Stop offset={0} stopColor={c['grad/cold']} stopOpacity={0} />
              <Stop offset={0.6} stopColor={c['grad/mid']} />
              <Stop offset={1} stopColor={c['grad/warm']} />
            </LinearGradient>
          </Defs>
          {[0, 1, 2].map(i => {
            const off = (i * 2 * Math.PI) / 3;
            return (
              <Path key={i} d={arc(off, off + 1.15)} stroke={c['grad/warm']} strokeOpacity={0.9} strokeWidth={3} strokeLinecap="round" fill="none" />
            );
          })}
          {[0, 1, 2].map(i => {
            const ha = (i * 2 * Math.PI) / 3 + 1.15;
            return <Circle key={'h' + i} cx={C + R * Math.cos(ha)} cy={C + R * Math.sin(ha)} r={3} fill={c['grad/warm']} />;
          })}
        </Svg>
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', width: S - 72, height: S - 72 }, inner]}>
        <Svg width={S - 72} height={S - 72}>
          {Array.from({ length: 24 }, (_, i) => {
            const lit = i % 6 === 0, an = (i / 24) * Math.PI * 2;
            return <Circle key={i} cx={ci + (ci - 4) * Math.cos(an)} cy={ci + (ci - 4) * Math.sin(an)} r={lit ? 3 : 2} fill={lit ? c['grad/mid'] : c['line/strong']} />;
          })}
        </Svg>
      </Animated.View>
      <View style={[{ width: S - 112, height: S - 112, borderRadius: 999, gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: dark ? c['surface/glass'] : c['surface/raised'], borderWidth: dark ? 1 : 0, borderColor: c['line/subtle'] }, dark ? null : shadow(false, 0.08, 8, 24)]}>
        <Icon name="flame" size={22} c="grad/warm" />
        <Dots value={String(count)} h={44} />
        <T v="Overline" c="text/secondary">Day streak</T>
      </View>
    </View>
  );
}
