import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useProgress } from '@/data/hooks';
import { useStore } from '@/data/store';
import { useTheme } from '@/theme';
import { Badge, Button, Col, Divider, IconBtn, ListRow, NavBar, Panel, Screen, Spacer, T, selectH } from '@/ui';

export default function RewardDetail() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const { c, dark } = useTheme();
  const { badges } = useProgress();
  const since = useStore(s => s.settings.since);
  const b = badges.find(x => x.key === key) || badges[0];
  const flip = useSharedValue(0);
  const [back, setBack] = useState(false);
  const front = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${flip.value * 180}deg` }], opacity: flip.value < 0.5 ? 1 : 0 }));
  const rear = useAnimatedStyle(() => ({ transform: [{ perspective: 800 }, { rotateY: `${flip.value * 180 - 180}deg` }], opacity: flip.value >= 0.5 ? 1 : 0, position: 'absolute' }));
  const toggle = () => { selectH(); setBack(!back); flip.value = withTiming(back ? 0 : 1, { duration: 500 }); };
  return (
    <Screen center gap={16} bottom={<Button label="Share badge" full onPress={() => Share.share({ message: b.earned ? `I earned the ${b.label} badge on Cold Start.` : `Working toward the ${b.label} badge on Cold Start.` })} />}>
      <View style={{ alignSelf: 'stretch' }}><NavBar right={<IconBtn icon="share" onPress={() => Share.share({ message: `${b.label} · Cold Start` })} />} /></View>
      <Spacer />
      <Pressable onPress={toggle} style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={240} height={240} style={{ position: 'absolute' }}>
          <Defs><RadialGradient id="bh" cx="50%" cy="50%" r="50%"><Stop offset={0} stopColor={c['tile/orange/mid']} stopOpacity={dark ? 0.26 : 0.3} /><Stop offset={0.42} stopColor={c['tile/orange/mid']} stopOpacity={(dark ? 0.26 : 0.3) * 0.72} /><Stop offset={1} stopColor={c['tile/orange/mid']} stopOpacity={0} /></RadialGradient></Defs>
          <Rect width={240} height={240} fill="url(#bh)" />
        </Svg>
        <Animated.View style={[{ opacity: b.earned ? 1 : 0.4 }, front]}><Badge k={b.earned ? b.key : 'streak120'} size={168} id="hero" /></Animated.View>
        <Animated.View style={[{ width: 168, height: 168, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: c['surface/raised'], padding: 20 }, rear]}>
          <T v="Overline" c="text/tertiary" align="center">{b.earned ? 'Earned' : 'To earn'}</T>
          <T v="Title/M" align="center">{b.need}</T>
          <T v="Body/S" c="text/tertiary" align="center">{Math.round(b.progress * 100)}% there</T>
        </Animated.View>
      </Pressable>
      <T v="Body/S" c="text/tertiary">Tap the badge to flip it</T>
      <Col gap={8} center>
        <T v="Heading/H1" align="center">{b.label}</T>
        <T v="Body/M" c="text/secondary" align="center">{b.earned ? `${b.need} · focusing since ${new Date(since).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}` : `${b.need} · ${Math.round(b.progress * 100)}% there`}</T>
      </Col>
      <View style={{ alignSelf: 'stretch' }}>
        <Panel pad={[6, 16]} gap={0}>
          <ListRow icon="sparkle" title="+50 sparks" sub={b.earned ? 'Added to your balance' : 'When you earn it'} h={56} />
          <Divider />
          <ListRow icon="flame" title="Streak" sub="Keep it warm: one block a day" h={56} onPress={() => router.push('/streak')} />
        </Panel>
      </View>
      <Spacer />
    </Screen>
  );
}
