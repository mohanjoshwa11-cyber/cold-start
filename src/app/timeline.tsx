import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { deckOf, end, KIND, lookOf } from '@/data/derive';
import { useDeck, useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { addDays, dur, fromKey, hm, MON_SHORT, WEEKDAYS } from '@/data/time';
import { shadow, useTheme } from '@/theme';
import { Col, Icon, IconBtn, LiveDot, NavBar, Press, Row, Segmented, T, TileBg, Screen } from '@/ui';
import { weekDays } from '@/data/derive';

function TimelineList() {
  const { c, dark } = useTheme();
  const deck = useDeck();
  const projects = useStore(s => s.projects);
  const { now } = useToday();
  const nowIdx = deck.findIndex(b => end(b) > now);
  if (!deck.length) return <T v="Body/M" c="text/tertiary" style={{ paddingVertical: 24 }}>Nothing planned today. Tap + to add a block.</T>;
  const rows: React.ReactNode[] = deck.map(b => {
    const isNow = b.start! <= now && end(b) > now && !b.done;
    const past = b.done || end(b) <= now;
    const look = lookOf(b, projects);
    return (
      <Row key={b.id} gap={12}>
        <T v="Numeric/S" c={isNow ? 'text/primary' : 'text/tertiary'} style={{ width: 44 }}>{hm(b.start!)}</T>
        <Press onPress={() => router.push({ pathname: '/item/[id]', params: { id: b.id } })} scaleTo={0.985} style={[{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 20, overflow: 'hidden', backgroundColor: c['card/fill'] }, dark && !isNow ? { borderWidth: 1, borderColor: c['card/stroke'] } : null, isNow ? shadow(dark, dark ? 0.4 : 0.12, 8, 24) : dark ? null : shadow(false, 0.03, 2, 8)]}>
          {isNow ? <TileBg fam={look.fam} radius={20} s1={2.2} s2={1.4} /> : null}
          <View style={{ width: 4, height: 32, borderRadius: 2, backgroundColor: isNow ? '#FFFFFF' : past ? c['state/done'] : c['line/strong'] }} />
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Label/M" c={isNow ? 'text/on-tile' : past ? 'text/tertiary' : 'text/primary'} strike={b.done} numberOfLines={1}>{b.title}</T>
            <T v="Body/S" c={isNow ? 'text/on-tile-2' : 'text/tertiary'}>{KIND[b.kind]} · {dur(b.duration)}</T>
          </Col>
          {isNow ? <T v="Overline" c="text/on-tile">Now</T> : past ? <Icon name="check" size={16} c="text/tertiary" /> : null}
        </Press>
      </Row>
    );
  });
  if (nowIdx >= 0) {
    rows.splice(nowIdx, 0, (
      <Row key="now" gap={8}>
        <LiveDot />
        <T v="Label/S" w={700}>{hm(now)}</T>
        <View style={{ flex: 1, height: 2, backgroundColor: c['tile/orange/core'] }} />
      </Row>
    ));
  }
  return <Col gap={8}>{rows}</Col>;
}

function WeekView() {
  const { c } = useTheme();
  const items = useStore(s => s.items);
  const { today } = useToday();
  const days = weekDays(today);
  return (
    <Col gap={10}>
      {days.map(d => {
        const deck = deckOf(items, d);
        const total = deck.reduce((a, b) => a + b.duration, 0);
        const done = deck.filter(b => b.done).length;
        const dt = fromKey(d);
        return (
          <Press key={d} onPress={() => router.push({ pathname: '/day/[date]', params: { date: d } })} scaleTo={0.99} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
            <Col style={{ width: 44 }}>
              <T v="Label/S" c={d === today ? 'text/primary' : 'text/tertiary'}>{WEEKDAYS[dt.getDay()].slice(0, 3)}</T>
              <T v="Numeric/M" c={d === today ? 'text/primary' : 'text/secondary'}>{dt.getDate()}</T>
            </Col>
            <View style={{ flex: 1, height: 8, flexDirection: 'row', gap: 3 }}>
              {deck.length ? deck.map(b => <View key={b.id} style={{ flex: b.duration, borderRadius: 4, backgroundColor: b.done ? c['state/done'] : d === today ? c['tile/orange/core'] : c['line/strong'] }} />) : <View style={{ flex: 1, borderRadius: 4, backgroundColor: c['line/subtle'] }} />}
            </View>
            <T v="Body/S" c="text/tertiary" style={{ width: 80, textAlign: 'right' }}>{deck.length ? `${done}/${deck.length} · ${dur(total)}` : '—'}</T>
          </Press>
        );
      })}
      <T v="Body/S" c="text/tertiary">{MON_SHORT[fromKey(days[0]).getMonth()]} {fromKey(days[0]).getDate()} – {fromKey(addDays(days[0], 6)).getDate()} · tap a day for its log</T>
    </Col>
  );
}

export default function Timeline() {
  const [tab, setTab] = useState(1);
  return (
    <Screen scroll gap={16}>
      <NavBar title="Today" right={<IconBtn icon="calendar" onPress={() => router.push('/calendar')} />} />
      <Segmented items={['Deck', 'Timeline', 'Week']} value={tab} onChange={i => (i === 0 ? router.back() : setTab(i))} />
      {tab === 1 ? <TimelineList /> : <WeekView />}
    </Screen>
  );
}
