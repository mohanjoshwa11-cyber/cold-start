import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useNow } from '@/data/hooks';
import { elapsedMs, useStore } from '@/data/store';
import { hm, nowMinutes } from '@/data/time';
import * as Sound from '@/services/sound';
import { Glyph, Col, Icon, IconBtn, ListRow, NavBar, Panel, Pill, Row, Screen, SecHead, T, selectH } from '@/ui';

const WAVE = [0.3, 0.5, 0.8, 0.6, 0.9, 0.7, 0.4, 0.6, 1, 0.8, 0.5, 0.7, 0.9, 0.6, 0.4, 0.5, 0.8, 0.6, 0.3, 0.5, 0.7, 0.9, 0.6, 0.4];
const LOCKED = ['ocean', 'wind', 'cafe'];

function Band({ v, i, on }: { v: number; i: number; on: boolean }) {
  const p = useSharedValue(0);
  useEffect(() => { p.set(on ? withRepeat(withTiming(1, { duration: 500 + (i % 5) * 120, easing: Easing.inOut(Easing.sin) }), -1, true) : withTiming(0)); }, [on, p, i]);
  const st = useAnimatedStyle(() => ({ height: Math.max(4, 56 * v * (0.55 + 0.45 * (on ? p.value : 0.3))) }));
  return <Animated.View style={[{ width: 4, borderRadius: 2, backgroundColor: '#FFFFFF', opacity: i < 10 ? 1 : 0.3 }, st]} />;
}

function Volume() {
  const vol = useStore(s => s.settings.volume);
  const [w, setW] = useState(1);
  const set = (x: number) => Sound.setVolume(Math.max(0, Math.min(1, x / w)));
  const g = Gesture.Pan().minDistance(0).onBegin(e => runOnJS(set)(e.x)).onUpdate(e => runOnJS(set)(e.x));
  return (
    <Row gap={12}>
      <Icon name="volume-2" size={18} c="text/on-tile" />
      <GestureDetector gesture={g}>
        <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ flex: 1, height: 24, justifyContent: 'center' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.3)' }}>
            <View style={{ width: `${vol * 100}%`, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' }} />
          </View>
        </View>
      </GestureDetector>
    </Row>
  );
}

export default function Sounds() {
  const sound = useStore(s => s.settings.sound);
  const unlocks = useStore(s => s.settings.unlocks);
  const focus = useStore(s => s.focus);
  const t = useNow(15000);
  const [playing, setPlaying] = useState(Sound.isPlaying());
  useEffect(() => Sound.onSoundChange(() => setPlaying(Sound.isPlaying())), []);
  const s = Sound.soundOf(sound);
  const owned = (k: string) => !LOCKED.includes(k) || unlocks.includes('pack-nature');
  const pick = (k: string) => {
    if (!owned(k)) { router.push('/rewards'); return; }
    selectH();
    useStore.getState().set({ sound: k });
    if (k === 'off') Sound.stop(); else Sound.play(k);
  };
  const toggle = () => (playing ? Sound.pause() : Sound.play(sound));
  const next = () => { const list = Sound.SOUNDS.filter(x => x.key !== 'off' && owned(x.key)); const i = list.findIndex(x => x.key === sound); pick(list[(i + 1) % list.length].key); };
  const endsAt = focus ? hm(nowMinutes(new Date(t)) + Math.ceil((focus.planned * 60000 - elapsedMs(focus, t)) / 60000)) : null;
  return (
    <Screen scroll gap={18}>
      <NavBar title="Sounds" />
      <Panel tile="blue" pad={20} gap={16}>
        <Row gap={12}>
          <Glyph icon="music" size={80} tile />
          <Row between align="center" style={{ flex: 1, height: 56 }}>{WAVE.map((v, i) => <Band key={i} v={v} i={i} on={playing} />)}</Row>
        </Row>
        <Col gap={4}>
          <T v="Heading/H2" c="text/on-tile">{s.title}</T>
          <T v="Body/S" c="text/on-tile-2">{playing ? (endsAt ? `Playing · fades out at ${endsAt}` : 'Playing') : s.key === 'off' ? 'Silence during focus' : 'Paused · plays when you focus'}</T>
        </Col>
        <Row gap={24} style={{ justifyContent: 'center' }}>
          <IconBtn icon="rotate-ccw" st="tile" onPress={() => Sound.restart()} />
          <IconBtn icon={playing ? 'pause' : 'play'} s={64} st="tile" is={26} onPress={toggle} />
          <IconBtn icon="skip-forward" st="tile" onPress={next} />
        </Row>
        <Volume />
      </Panel>
      <View>
        <SecHead title="Library" action={unlocks.includes('pack-nature') ? undefined : 'Packs'} onAction={() => router.push('/rewards')} />
        {Sound.SOUNDS.map(x => (
          <ListRow key={x.key} icon={x.icon} title={x.title} sub={owned(x.key) ? x.sub : `${x.sub} · 300 sparks`} onPress={() => pick(x.key)}
            right={x.key === sound ? <Pill label={playing ? 'Playing' : 'Selected'} on h={24} /> : owned(x.key) ? undefined : <Icon name="lock" size={16} c="text/tertiary" />} chev={x.key !== sound && owned(x.key)} />
        ))}
      </View>
    </Screen>
  );
}
