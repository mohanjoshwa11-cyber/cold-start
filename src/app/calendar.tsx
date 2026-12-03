import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Ring } from '@/components/Ring';
import { deckOf, focusMin, mondayOffset, monthDays } from '@/data/derive';
import { useProgress, useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { durShort, fromKey, MONTHS } from '@/data/time';
import { TodayStrip } from '@/components/TodayStrip';
import { shadow, useTheme } from '@/theme';
import { Bot, Col, Icon, IconBtn, NavBar, Panel, Press, Row, Screen, Segmented, T, WarmFill } from '@/ui';

export default function CalendarMonth() {
  const { c } = useTheme();
  const { today, now } = useToday();
  const sessions = useStore(s => s.sessions);
  const items = useStore(s => s.items);
  const goal = useStore(s => s.settings.goalHours) * 60;
  const { streak } = useProgress();
  const t = fromKey(today);
  const [ym, setYm] = useState<[number, number]>([t.getFullYear(), t.getMonth()]);
  const [sel, setSel] = useState(today);
  const days = monthDays(ym[0], ym[1]);
  const cells: (string | null)[] = [...Array(mondayOffset(days[0])).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  const shift = (n: number) => { const d = new Date(ym[0], ym[1] + n, 1); setYm([d.getFullYear(), d.getMonth()]); };
  const selDeck = deckOf(items, sel);
  const selMin = focusMin(sessions, sel);
  const sd = fromKey(sel);

  return (
    <Screen scroll gap={16}>
      <NavBar title={`${MONTHS[ym[1]]} ${ym[0]}`} right={<IconBtn icon="plus" onPress={() => router.push({ pathname: '/add', params: { date: sel } })} />} />
      <Segmented items={['Day', 'Week', 'Month']} value={2} onChange={i => (i === 0 ? router.push({ pathname: '/day/[date]', params: { date: sel } }) : i === 1 ? router.push('/timeline') : null)} />
      <Row between>
        <IconBtn icon="chevron-left" s={36} st="outline" onPress={() => shift(-1)} />
        <T v="Label/M" c="text/secondary">{MONTHS[ym[1]]}</T>
        <IconBtn icon="chevron-right" s={36} st="outline" onPress={() => shift(1)} />
      </Row>
      <Col gap={8}>
        <Row between>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <View key={i} style={{ width: 40, alignItems: 'center' }}><T v="Label/S" c="text/tertiary">{d}</T></View>)}</Row>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <Row key={r} between>
            {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
              if (!d) return <View key={i} style={{ width: 40, height: 40 }} />;
              const isToday = d === today, fut = d > today, min = focusMin(sessions, d), isSel = d === sel;
              return (
                <Press key={d} onPress={() => setSel(d)} haptic={false} style={[{ width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }, isToday ? shadow(true, 0.4, 4, 14) : null, isSel && !isToday ? { borderWidth: 1.5, borderColor: c['text/primary'] } : null]}>
                  {isToday ? <WarmFill /> : null}
                  {!isToday && !fut ? <View style={{ position: 'absolute' }}><Ring size={40} progress={min / goal} inner={0.88} /></View> : null}
                  <T v="Label/M" w={isToday ? 700 : undefined} c={isToday ? 'cta/on' : fut ? 'text/tertiary' : 'text/primary'}>{fromKey(d).getDate()}</T>
                </Press>
              );
            })}
          </Row>
        ))}
      </Col>
      <Row between>
        <Row gap={6}><Ring size={14} progress={0.75} inner={0.7} /><T v="Body/S" c="text/tertiary">Ring = share of your daily goal</T></Row>
        <Row gap={6}><Icon name="flame" size={14} c="tile/orange/core" /><T v="Label/S" c="text/secondary">{streak} days</T></Row>
      </Row>
      <Panel onPress={() => router.push({ pathname: '/day/[date]', params: { date: sel } })}>
        <Row gap={12}>
          <Bot pose="calendar" size={40} float={false} />
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Title/M">{['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][sd.getDay()]} {sd.getDate()}</T>
            <T v="Body/S" c="text/tertiary">{durShort(selMin)} focused · {selDeck.filter(b => b.done).length} of {selDeck.length} blocks</T>
          </Col>
          <IconBtn icon="chevron-right" s={36} onPress={() => router.push({ pathname: '/day/[date]', params: { date: sel } })} />
        </Row>
        <TodayStrip deck={selDeck} now={sel === today ? now : sel < today ? 1e4 : -1} />
      </Panel>
    </Screen>
  );
}
