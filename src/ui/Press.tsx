import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { tapH } from './haptics';

const AP = Animated.createAnimatedComponent(Pressable);

/** Pressable that dims and sinks in 0.1 s, springs back on release (the kit's press feedback). */
export function Press({ style, scaleTo = 0.97, haptic = true, onPress, children, ...rest }: PressableProps & { style?: ViewStyle | (ViewStyle | null | false | undefined)[]; scaleTo?: number; haptic?: boolean; children?: React.ReactNode }) {
  const s = useSharedValue(1);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: 0.88 + (s.value - scaleTo) / (1 - scaleTo) * 0.12 }));
  return (
    <AP
      {...rest}
      onPressIn={e => { s.value = withTiming(scaleTo, { duration: 100 }); rest.onPressIn?.(e); }}
      onPressOut={e => { s.value = withSpring(1, { mass: 1, stiffness: 300, damping: 30 }); rest.onPressOut?.(e); }}
      onPress={e => { if (haptic) tapH(); onPress?.(e); }}
      style={[style as ViewStyle, st]}>
      {children}
    </AP>
  );
}
