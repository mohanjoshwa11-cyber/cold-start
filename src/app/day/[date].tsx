import { router, useLocalSearchParams } from 'expo-router';
import { Share, View } from 'react-native';

import { deckOf, end, focusMin, KIND, sessionsOn } from '@/data/derive';
import { useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { dur, hm, longDay } from '@/data/time';
import { useTheme } from '@/theme';
import { Bot, Col, Dots, IconBtn, LiveDot, NavBar, Panel, Row, Screen, SecHead, T, Ticks } from '@/ui';

type Log = { t: number; title: string; meta: string; st: 'done' | 'gap' | 'now' | 'todo' };

function LogRow({ l, last }: { l: Log; last: boolean }) {
  const { c } = useTheme();
  const live = l.st === 'now';
  return (
    <Row gap={12} align="flex-start">
      <T v="Numeric/S" c={live ? 'text/primary' : 'text/tertiary'} style={{ width: 44, paddingTop: 2 }}>{hm(l.t)}</T>
      <View style={{ width: 12, alignItems: 'center', gap: 4, paddingTop: 4 }}>
        {live ? <LiveDot /> : <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: l.st === 'gap' || l.st === 'todo' ? 'transparent' : c['text/secondary'], borderWidth: l.st === 'gap' || l.st === 'todo' ? 1 : 0, borderColor: c['line/strong'] }} />}
        {!last ? <View style={{ width: 2, height: 40, backgroundColor: live ? c['tile/orange/core'] : c['line/subtle'] }} /> : null}
      </View>
      <Col gap={2} style={{ flex: 1, paddingBottom: 12 }}>
        <T v="Label/M" c={l.st === 'gap' || l.st === 'todo' ? 'text/secondary' : 'text/primary'}>{l.title}</T>
        <T v="Body/S" c={live ? 'accent/text' : 'text/tertiary'}>{l.meta}</T>
      </Col>
    </Row>
  );
}

export default function DayLog() {
  const { date } = useLocalSearchParams<{ date: string }>();
  const { today, now } = useToday();
  const items = useStore(s => s.items);
  const sessions = useStore(s => s.sessions);
  const focus = useStore(s => s.focus);
  const goal = useStore(s => s.settings.goalHours) * 60;
  const day = date || today;
  const deck = deckOf(items, day);
  const min = focusMin(sessions, day);
  const done = deck.filter(b => b.done).length;
  const ss = sessionsOn(sessions, day);
  const breaks = sessions.filter(s => s.kind === 'break' && s.start.slice(0, 10) === day);

  const logs: Log[] = [];
  const mins = (iso: string) => { const d = new Date(iso); return d.getHours() * 60 + d.getMinutes(); };
  for (const s of ss) logs.push({ t: mins(s.start), title: s.title, meta: `Focus · ${dur(s.minutes)}${s.sound && s.sound !== 'off' ? '' : ''}`, st: 'done' });
  for (const b of breaks) logs.push({ t: mins(b.start), title: 'Break', meta: `Break · ${dur(b.minutes)}`, st: 'gap' });
  for (const b of deck) {
    if (ss.some(s => s.itemId === b.id) || (focus && day === today && focus.itemId === b.id)) continue;
    const isNow = day === today && b.start! <= now && end(b) > now && !b.done;
    logs.push({ t: b.start!, title: b.title, meta: `${KIND[b.kind]} · ${dur(b.duration)}${b.done ? '' : isNow ? ' · in progress' : day < today || end(b) <= now ? ' · skipped' : ' · planned'}`, st: b.done ? 'done' : isNow ? 'now' : 'todo' });
  }
  if (focus && day === today) logs.push({ t: now, title: focus.title, meta: 'Focus · in progress', st: 'now' });
  logs.sort((a, b) => a.t - b.t);

  const h = Math.floor(min / 60), m = min % 60;
  const share = () => Share.share({ message: `${longDay(day)} · ${dur(min)} focused · ${done} of ${deck.length} blocks done — Cold Start` });
  const toGo = Math.max(0, goal - min);

  return (
    <Screen scroll gap={18}>
      <NavBar title={longDay(day)} right={<IconBtn icon="share" onPress={share} />} />
      <Panel tile="green" pad={20}>
        <Row between align="flex-end">
          <Col gap={6}>
            <Row gap={6} align="flex-end"><Dots value={`${h}:${String(m).padStart(2, '0')}`} h={48} c="text/on-tile" /><T v="Title/M" c="text/on-tile-2">h</T></Row>
            <T v="Body/S" c="text/on-tile-2">focused {day === today ? 'today' : 'this day'}</T>
          </Col>
          <Col gap={2} style={{ alignItems: 'flex-end' }}>
            <T v="Numeric/M" c="text/on-tile">{done} of {deck.length}</T>
            <T v="Body/S" c="text/on-tile-2">blocks done</T>
          </Col>
        </Row>
        <Ticks n={30} done={Math.round(Math.min(1, min / goal) * 30)} tile />
        <T v="Label/S" c="text/on-tile-2">Goal {dur(goal)} · {toGo ? `${dur(toGo)} to go` : 'met'}</T>
      </Panel>
      <View style={{ gap: 4 }}>
        <SecHead title="Logged for you" action="Report" onAction={() => router.push({ pathname: '/reports', params: { date: day } })} />
        {logs.length ? logs.map((l, i) => <LogRow key={i} l={l} last={i === logs.length - 1} />) : <T v="Body/M" c="text/tertiary" style={{ paddingVertical: 12 }}>Nothing logged on this day.</T>}
      </View>
      <Panel pad={16}>
        <Row gap={12} align="flex-start">
          <Bot pose="stats" size={40} float={false} />
          <Col gap={4} style={{ flex: 1 }}>
            <T v="Label/M">For tomorrow</T>
            <T v="Body/M" c="text/secondary">{ss.length ? `Your first start was ${hm(Math.min(...ss.map(s => mins(s.start))))}. Tomorrow opens with a 10-minute warm-up before your first block.` : 'Start with one short block tomorrow. Ten minutes is enough to warm up.'}</T>
          </Col>
        </Row>
      </Panel>
    </Screen>
  );
}
