import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { DeckCard } from '@/components/DeckCard';
import { end, KIND, liveOf } from '@/data/derive';
import { useDeck, useProgress, useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { dur, hm, longDay } from '@/data/time';
import { softShadow, useTheme } from '@/theme';
import { Bot, Button, Chip, Col, Icon, IconBtn, Press, Row, Screen, Spacer, T, tapH } from '@/ui';

function HomeTop({ left }: { left: number }) {
  const { c, dark } = useTheme();
  const { today } = useToday();
  const { streak } = useProgress();
  return (
    <Row between>
      <IconBtn icon="menu" onPress={() => router.push('/menu')} />
      <Pressable onPress={() => router.push('/timeline')} style={{ alignItems: 'center' }}>
        <T v="Label/M">{longDay(today)}</T>
        <T v="Body/S" c="text/tertiary">{left ? `${left} block${left === 1 ? '' : 's'} left` : 'Deck clear'}</T>
      </Pressable>
      <Press onPress={() => router.push('/rewards')} style={[{ height: 44, paddingHorizontal: 14, gap: 6, borderRadius: 999, flexDirection: 'row', alignItems: 'center', backgroundColor: c['surface/raised'] }, softShadow(dark)]}>
        <Icon name="flame" size={18} c="tile/orange/core" />
        <T v="Label/M" w={700}>{streak}</T>
      </Press>
    </Row>
  );
}

/** Today's blocks as a thin timeline: past greyed, now warm, upcoming outlined. */
export function TodayStrip({ deck, now }: { deck: ReturnType<typeof useDeck>; now: number }) {
  const { c } = useTheme();
  if (!deck.length) return null;
  const from = Math.min(8 * 60, deck[0].start!), to = Math.max(22 * 60, end(deck[deck.length - 1]));
  return (
    <View style={{ height: 8, flexDirection: 'row' }}>
      {deck.map(b => {
        const isNow = b.start! <= now && end(b) > now && !b.done;
        const past = b.done || end(b) <= now;
        return (
          <View key={b.id} style={{ position: 'absolute', left: `${((b.start! - from) / (to - from)) * 100}%`, width: `${Math.max(1.5, (b.duration / (to - from)) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: isNow ? c['tile/orange/core'] : past ? c['state/done'] : c['line/strong'] }} />
        );
      })}
    </View>
  );
}

function LaterRow({ time, title, sub, onPress }: { time: string; title: string; sub: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} scaleTo={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12 }}>
      <T v="Numeric/S" c="text/secondary" style={{ width: 44 }}>{time}</T>
      <View style={{ flex: 1, gap: 2 }}>
        <T v="Body/L" numberOfLines={1}>{title}</T>
        <T v="Body/S" c="text/tertiary">{sub}</T>
      </View>
      <Icon name="chevron-right" size={16} c="text/tertiary" />
    </Press>
  );
}

function AddBar() {
  const { c, dark } = useTheme();
  return (
    <Row gap={10}>
      <Press onPress={() => router.push('/add')} scaleTo={0.99} style={[{ flex: 1, height: 52, borderRadius: 999, paddingHorizontal: 20, justifyContent: 'center', backgroundColor: c['surface/raised'] }, softShadow(dark)]}>
        <T v="Body/M" c="text/tertiary" numberOfLines={1}>Add a task, like “Call mom at 6 pm”</T>
      </Press>
      <IconBtn icon="plus" s={52} st="accent" onPress={() => router.push('/add')} />
    </Row>
  );
}

function Empty() {
  return (
    <>
      <Spacer />
      <View style={{ height: 240, alignItems: 'center', justifyContent: 'center' }}>
        <Bot pose="search" size={200} />
      </View>
      <Col gap={10} center>
        <T v="Heading/H2" align="center">Your deck is empty</T>
        <T v="Body/L" c="text/secondary" align="center" style={{ maxWidth: 300 }}>Add the one thing you want done today. Cold Start finds it a slot.</T>
      </Col>
      <Button label="Add your first task" full onPress={() => router.push('/add')} />
      <Row gap={8} wrap style={{ justifyContent: 'center' }}>
        {['Deep work · 50 min', 'Read 20 pages', 'Gym at 6 pm'].map(x => (
          <Chip key={x} label={x} onPress={() => router.push({ pathname: '/add', params: { text: x.replace(' · ', ' ') } })} />
        ))}
      </Row>
      <Spacer />
    </>
  );
}

export default function Home() {
  const onboarded = useStore(s => s.settings.onboarded);
  const projects = useStore(s => s.projects);
  const focus = useStore(s => s.focus);
  const lastAdded = useStore(s => s.lastAdded);
  const items = useStore(s => s.items);
  const deck = useDeck();
  const { now } = useToday();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const [offset, setOffset] = useState(0); // 0 = the live card; swipe to look ahead
  const [toast, setToast] = useState<string | null>(null);

  const live = useMemo(() => liveOf(deck, now), [deck, now]);
  const upcoming = useMemo(() => deck.filter(i => !i.done && i.id !== live?.item.id && i.start! >= (live?.item.start ?? now)), [deck, live, now]);
  const shown = offset === 0 ? live?.item : upcoming[offset - 1];
  const left = deck.filter(i => !i.done).length;

  useEffect(() => {
    if (!lastAdded) return;
    const it = items.find(i => i.id === lastAdded);
    if (!it) return;
    setToast(`Added · ${it.title}${it.start != null ? ` at ${hm(it.start, { ampm: true })}` : ''}`);
    useStore.setState({ lastAdded: undefined });
    const id = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(id);
  }, [lastAdded, items]);

  const x = useSharedValue(0);
  const go = (dir: number) => {
    const max = upcoming.length;
    setOffset(o => Math.max(0, Math.min(max, o + dir)));
  };
  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .onUpdate(e => { x.value = e.translationX; })
    .onEnd(e => {
      const dir = e.translationX < -80 ? 1 : e.translationX > 80 ? -1 : 0;
      if (dir) {
        x.value = withTiming(dir > 0 ? -width : width, { duration: 220 }, () => {
          runOnJS(go)(dir);
          runOnJS(tapH)();
          x.value = dir > 0 ? width * 0.4 : -width * 0.4;
          x.value = withSpring(0, { stiffness: 300, damping: 30 });
        });
      } else x.value = withSpring(0, { stiffness: 300, damping: 30 });
    });
  const cardSt = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${x.value / 40}deg` }] }));

  if (!onboarded) return <Redirect href="/welcome" />;
  if (focus) return <Redirect href="/focus" />;

  if (!deck.length) {
    return (
      <Screen>
        <HomeTop left={0} />
        <Empty />
      </Screen>
    );
  }

  const state = offset === 0 && live ? live.state : 'next';
  const startFocus = () => {
    if (!shown) return;
    useStore.getState().startFocus({ itemId: shown.id });
    router.push('/focus');
  };
  const later = upcoming.slice(offset, offset + 3);

  return (
    <Screen scroll gap={18} bottom={<AddBar />}>
      {toast ? (
        <Animated.View entering={FadeIn} exiting={FadeOut} style={{ height: 52, borderRadius: 999, paddingLeft: 6, paddingRight: 8, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c['surface/raised'], borderWidth: 1, borderColor: c['line/subtle'] }}>
          <Bot pose="done" size={40} float={false} />
          <T v="Label/M" style={{ flex: 1 }} numberOfLines={1}>{toast}</T>
          <Press onPress={() => { const id = items[items.length - 1]?.id; if (id) useStore.getState().removeItem(id); setToast(null); }} style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: c['accent/soft'] }}>
            <T v="Label/S">Undo</T>
          </Press>
        </Animated.View>
      ) : null}
      <HomeTop left={left} />
      {shown ? (
        <View style={{ alignItems: 'center' }}>
          {upcoming.length - offset > 1 ? <View style={{ width: '80%', height: 20, borderRadius: 20, backgroundColor: c['card/peek'], opacity: 0.7, marginBottom: -10 }} /> : null}
          {upcoming.length - offset > 0 ? <View style={{ width: '90%', height: 20, borderRadius: 22, backgroundColor: c['card/peek'], opacity: 0.9, marginBottom: -10 }} /> : null}
          <GestureDetector gesture={pan}>
            <Animated.View style={[{ alignSelf: 'stretch' }, cardSt]}>
              <Pressable onPress={() => router.push({ pathname: '/item/[id]', params: { id: shown.id } })}>
                <DeckCard item={shown} state={state} projects={projects} now={now} />
              </Pressable>
            </Animated.View>
          </GestureDetector>
        </View>
      ) : (
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 24 }}>
          <Bot pose="party" size={120} />
          <T v="Heading/H3">Deck clear for today</T>
          <T v="Body/M" c="text/secondary">Every block is done. Warm finish.</T>
        </View>
      )}
      {offset > 0 ? (
        <Button label="Back to the live card" variant="Secondary" full onPress={() => setOffset(0)} />
      ) : shown ? (
        <Button label={state === 'now' ? 'Start focus' : `Start ${KIND[shown.kind].toLowerCase()} now`} icon="play" full onPress={startFocus} />
      ) : (
        <Button label="See your daily report" variant="Secondary" full onPress={() => router.push('/reports')} />
      )}
      <Col gap={10}>
        <Row between>
          <T v="Label/M" c="text/secondary">Today</T>
          {later[0] ? <T v="Label/M" c="text/tertiary" numberOfLines={1}>{offset ? 'Then' : 'Next'} · {later[0].title}, {hm(later[0].start!)}</T> : null}
        </Row>
        <TodayStrip deck={deck} now={now} />
        {later.map(i => (
          <LaterRow key={i.id} time={hm(i.start!)} title={i.title} sub={`${KIND[i.kind]} · ${dur(i.duration)}`} onPress={() => router.push({ pathname: '/item/[id]', params: { id: i.id } })} />
        ))}
      </Col>
    </Screen>
  );
}
