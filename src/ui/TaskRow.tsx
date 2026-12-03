import { useEffect, useRef } from 'react';
import { View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { successH } from './haptics';
import { Icon } from './Icon';
import { Press } from './Press';
import { T } from './Text';

/** Tap: the check pops to 28 pt in lime with a glow (0.16 s, ease-out-back), settles to ink (0.24 s spring), then the title strikes through. */
export function TaskRow({ title, meta, done, onToggle, onPress }: { title: string; meta?: string; done: boolean; onToggle: () => void; onPress?: () => void }) {
  const { c } = useTheme();
  const s = useSharedValue(1);
  const lime = useSharedValue(0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (done) {
      s.set(withSequence(withTiming(28 / 24, { duration: 160, easing: Easing.out(Easing.back(2)) }), withSpring(1, { stiffness: 300, damping: 30 })));
      lime.set(withSequence(withTiming(1, { duration: 160 }), withTiming(0, { duration: 240 })));
    }
  }, [done, s, lime]);
  const box = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  const glow = useAnimatedStyle(() => ({ opacity: lime.value }));
  return (
    <Animated.View layout={LinearTransition.springify().damping(26).stiffness(220)} entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)}>
    <Press onPress={onPress || onToggle} haptic={false} scaleTo={0.99} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Press onPress={() => { if (!done) successH(); onToggle(); }} haptic={false} hitSlop={10} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ width: 24, height: 24, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? c['accent/500'] : 'transparent', borderWidth: done ? 0 : 1.5, borderColor: c['line/strong'] }, box]}>
          <Animated.View style={[{ position: 'absolute', inset: 0, borderRadius: 999, backgroundColor: c['accent/lime'], shadowColor: c['accent/lime'], shadowOpacity: 0.7, shadowRadius: 7 }, glow]} />
          {done ? <Icon name="check" size={16} c="accent/on" sw={2} /> : null}
        </Animated.View>
      </Press>
      <View style={{ flex: 1 }}>
        <T v="Body/L" c={done ? 'text/tertiary' : 'text/primary'} strike={done} numberOfLines={2}>{title}</T>
      </View>
      {meta ? <T v="Label/S" c="text/tertiary">{meta}</T> : null}
    </Press>
    </Animated.View>
  );
}
