import { useKeepAwake } from 'expo-keep-awake';
import { Redirect, router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';

import { drain } from '@/components/Liquid';
import { Ring } from '@/components/Ring';
import { lookOf } from '@/data/derive';
import { useNow } from '@/data/hooks';
import { elapsedMs, useStore } from '@/data/store';
import { hm, nowMinutes, pad } from '@/data/time';
import { logSessionToCalendar } from '@/services/calendar';
import * as Sound from '@/services/sound';
import { shadow, softShadow, useTheme } from '@/theme';
import { Bot, Col, Dots, Icon, IconBtn, LiveDot, Press, Row, Screen, Spacer, T, Ticks, TileBg, heavyH, successH, tapH } from '@/ui';

const mmss = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`; };

function CountIn({ onDone, title, sub }: { onDone: () => void; title: string; sub: string }) {
  const [i, setI] = useState(0);
  const steps = ['3', '2', '1', 'Go'];
  useEffect(() => {
    tapH();
    if (i >= 3) { const t = setTimeout(onDone, 600); return () => clearTimeout(t); }
    const t = setTimeout(() => setI(i + 1), 800);
    return () => clearTimeout(t);
  }, [i, onDone]);
  return (
    <Screen center gap={16}>
      <Spacer />
      <T v="Label/M" c="accent/text">Captured from your deck</T>
      <T v="Heading/H2" align="center" style={{ maxWidth: 300 }}>{title}</T>
      <Ring size={240} progress={(i + 1) / 4} inner={0.97}>
        <Animated.View key={i} entering={ZoomIn.duration(200).easing(Easing.out(Easing.back(2)))}>
          {steps[i] === 'Go' ? <T v="Display/XL">Go</T> : <Dots value={steps[i]} h={88} />}
        </Animated.View>
      </Ring>
      <T v="Body/S" c="text/tertiary">{sub}</T>
      <Spacer />
    </Screen>
  );
}

export default function Focus() {
  useKeepAwake();
  const { c, dark } = useTheme();
  const focus = useStore(s => s.focus);
  const items = useStore(s => s.items);
  const projects = useStore(s => s.projects);
  const settings = useStore(s => s.settings);
  const { pauseFocus, resumeFocus, extendFocus, endFocus } = useStore.getState();
  const t = useNow(1000);
  const [counting, setCounting] = useState(() => !!focus && Date.now() - focus.firstStart < 2000);
  const timeUp = !!focus && !counting && elapsedMs(focus, t) >= focus.planned * 60000;
  const ended = useRef(false);
  const finishRef = useRef<(c: boolean) => void>(() => {});
  const pulse = useSharedValue(1);
  const heroSt = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const minute = focus ? Math.floor(elapsedMs(focus, t) / 60000) : 0;
  useEffect(() => { if (minute > 0) pulse.set(withSequence(withTiming(1.03, { duration: 120 }), withTiming(1, { duration: 200 }))); }, [minute, pulse]);

  useEffect(() => {
    if (!focus || counting) return;
    if (!focus.pausedAt) Sound.play(settings.sound); else Sound.pause();
  }, [focus?.pausedAt, counting, settings.sound, focus]);
  useEffect(() => () => { if (!useStore.getState().focus) Sound.stop(); }, []);

  useEffect(() => { if (timeUp) finishRef.current(true); }, [timeUp]);
  if (!focus) return <Redirect href="/" />;
  const item = focus.itemId ? items.find(i => i.id === focus.itemId) : undefined;
  const look = item ? lookOf(item, projects) : { fam: 'green' as const, pose: 'write' };
  const ms = elapsedMs(focus, t);
  const plannedMs = focus.planned * 60000;
  const remain = plannedMs - ms;
  const paused = !!focus.pausedAt;
  const endsAt = nowMinutes(new Date(t)) + Math.ceil(remain / 60000);
  const nextItem = items.filter(i => i.date === item?.date && i.start != null && !i.done && i.id !== item?.id && i.start >= (item?.start ?? nowMinutes(new Date(t)))).sort((a, b) => a.start! - b.start!)[0];

  function finish(complete: boolean) {
    if (ended.current) return;
    ended.current = true;
    const s = endFocus({ markDone: complete });
    Sound.stop();
    if (s) logSessionToCalendar(s).catch(() => {});
    if (s) { successH(); drain({ label: `+${s.minutes}m`, sub: complete ? 'Block done' : 'Focus logged', onCovered: () => router.replace({ pathname: '/done', params: { id: s.id } }) }); } else router.replace('/');
  }
  // eslint-disable-next-line react-hooks/refs
  finishRef.current = finish;


  if (counting) return <CountIn title={focus.title} sub={`${focus.planned} min · ${Sound.soundOf(settings.sound).title} · Notifications held`} onDone={() => { heavyH(); setCounting(false); }} />;

  const warm = !paused;
  const T1 = warm ? 'text/on-tile' : 'text/tertiary', T2 = warm ? 'text/on-tile-2' : 'text/tertiary';
  return (
    <Screen gap={20} style={{ alignItems: 'center' }}>
      <Row between style={{ alignSelf: 'stretch' }}>
        <IconBtn icon="chevron-down" onPress={() => router.replace('/')} />
        <Press onPress={() => router.push('/sounds')} style={[{ height: 36, paddingHorizontal: 12, gap: 6, borderRadius: 999, flexDirection: 'row', alignItems: 'center', backgroundColor: c['surface/raised'] }, softShadow(dark)]}>
          <Icon name="music" size={16} />
          <T v="Label/S">{Sound.soundOf(settings.sound).title}</T>
        </Press>
      </Row>
      <Col gap={8} center>
        <View style={{ height: 28, paddingHorizontal: 12, gap: 6, borderRadius: 999, flexDirection: 'row', alignItems: 'center', backgroundColor: c['accent/soft'] }}>
          <Icon name="layers" size={14} c="text/secondary" />
          <T v="Label/S" c="text/secondary">{item?.start != null ? `Captured from your deck · ${hm(item.start)}–${hm(item.start + item.duration)}` : 'Quick focus'}</T>
        </View>
        <T v="Heading/H2" align="center" numberOfLines={2}>{focus.title}</T>
      </Col>
      <Animated.View style={[{ alignSelf: 'stretch', borderRadius: 40, overflow: 'hidden', paddingTop: 18, paddingHorizontal: 22, paddingBottom: 22, gap: 18, alignItems: 'center', backgroundColor: c['card/fill'] }, warm ? shadow(dark, dark ? 0.5 : 0.14, 14, 32) : softShadow(dark), heroSt]}>
        {warm ? <TileBg fam={look.fam} radius={40} /> : null}
        <Row between style={{ alignSelf: 'stretch' }}>
          <Row gap={6}>
            {warm ? <LiveDot /> : <Icon name="pause" size={14} c="text/tertiary" />}
            <T v="Overline" c={T2}>{paused ? 'Paused' : `Focus${item?.projectId ? ' · ' + (projects.find(p => p.id === item.projectId)?.name || '') : ''}`}</T>
          </Row>
          <Bot pose={paused ? 'paused' : look.pose} shape={paused ? undefined : look.shape} trait={look.trait} size={40} tile={warm} float={false} />
        </Row>
        <Dots value={mmss(remain)} h={80} c={T1} />
        <View style={{ alignSelf: 'stretch' }}><Ticks n={30} done={Math.max(1, Math.round((ms / plannedMs) * 30))} h={36} tile={warm} /></View>
        <Row between style={{ alignSelf: 'stretch' }}>
          <T v="Label/S" c={T2}>{paused ? `Paused for ${mmss(t - focus.pausedAt!)}` : `${Math.floor(ms / 60000)} of ${focus.planned} min`}</T>
          <T v="Label/S" c={T2}>Ends {hm(endsAt)}</T>
        </Row>
      </Animated.View>
      <Spacer />
      <Row gap={28}>
        <IconBtn icon="stop" s={56} onPress={() => finish(ms >= plannedMs * 0.8)} />
        {paused ? <IconBtn icon="play" s={80} st="accent" is={28} onPress={resumeFocus} /> : <IconBtn icon="pause" s={80} st="accent" is={28} onPress={pauseFocus} />}
        {paused ? <IconBtn icon="coffee" s={56} onPress={() => router.push('/break')} /> : <IconBtn label="+10" s={56} onPress={() => extendFocus(10)} />}
      </Row>
      <T v="Label/S" c="text/tertiary">{nextItem ? `Next · ${nextItem.title} at ${hm(nextItem.start!)}` : 'Nothing after this. Warm finish.'}</T>
    </Screen>
  );
}
