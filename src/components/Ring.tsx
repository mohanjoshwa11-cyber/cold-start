import { useEffect, useId } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/theme';

const AC = Animated.createAnimatedComponent(Circle);

/** An arc ring: a subtle track and a warm (amber → orange) sweep from 12 o'clock. `inner` = inner radius / outer radius. */
export function Ring({ size, progress, inner = 0.94, animate, duration = 1200, delay = 0, color, track = true, children }: { size: number; progress: number; inner?: number; animate?: boolean; duration?: number; delay?: number; color?: string; track?: boolean; children?: React.ReactNode }) {
  const { c } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const sw = (size / 2) * (1 - inner);
  const r = size / 2 - sw / 2;
  const L = 2 * Math.PI * r;
  const p = useSharedValue(animate ? 0 : progress);
  useEffect(() => {
    p.value = animate ? withDelay(delay, withTiming(progress, { duration, easing: Easing.out(Easing.cubic) })) : withTiming(progress, { duration: 300 });
  }, [progress, animate, duration, delay, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: L * (1 - Math.max(0, Math.min(1, p.value))) }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <Stop offset={0} stopColor={c['tile/orange/mid']} />
            <Stop offset={1} stopColor={c['tile/orange/core']} />
          </LinearGradient>
        </Defs>
        {track ? <Circle cx={size / 2} cy={size / 2} r={r} stroke={c['line/subtle']} strokeWidth={sw} fill="none" /> : null}
        <AC cx={size / 2} cy={size / 2} r={r} stroke={color || `url(#${id})`} strokeWidth={sw} fill="none" strokeLinecap="round" strokeDasharray={`${L} ${L}`} animatedProps={props} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </Svg>
      {children}
    </View>
  );
}
