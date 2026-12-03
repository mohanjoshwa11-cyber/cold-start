import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { todosOf } from '@/data/derive';
import { useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { hm, relDay } from '@/data/time';
import type { Item } from '@/data/types';
import { Bot, IconBtn, NavBar, Panel, Row, Screen, SecHead, Segmented, T, TaskRow } from '@/ui';

export default function Todo() {
  const items = useStore(s => s.items);
  const toggle = useStore(s => s.toggleItem);
  const { today } = useToday();
  const [tab, setTab] = useState(1);
  const all = todosOf(items);
  const sort = (a: Item, b: Item) => (a.date || '').localeCompare(b.date || '') || (a.start ?? 1e4) - (b.start ?? 1e4);
  const inbox = all.filter(i => !i.done && !i.date);
  const todays = all.filter(i => i.date && i.date <= today && (!i.done || i.doneAt?.slice(0, 10) === today || i.date === today)).sort(sort);
  const upcoming = all.filter(i => !i.done && i.date && i.date > today).sort(sort);
  const done = all.filter(i => i.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));
  const meta = (i: Item) => (i.done && tab !== 3 ? 'Done' : i.start != null ? hm(i.start, { ampm: true }) : i.date ? (i.date < today ? 'Overdue' : relDay(i.date, today)) : 'Any time');
  const open = (i: Item) => router.push({ pathname: '/item/[id]', params: { id: i.id } });
  const list = (title: string, xs: Item[]) => (
    <View>
      <SecHead title={`${title} · ${xs.length}`} />
      {xs.map(i => <TaskRow key={i.id} title={i.title} meta={meta(i)} done={i.done} onToggle={() => toggle(i.id)} onPress={() => open(i)} />)}
      {!xs.length ? <T v="Body/M" c="text/tertiary" style={{ paddingVertical: 12 }}>Nothing here.</T> : null}
    </View>
  );
  return (
    <Screen scroll gap={20}>
      <NavBar title="To-do" right={<IconBtn icon="plus" onPress={() => router.push('/add')} />} />
      <Segmented items={['Inbox', 'Today', 'Upcoming', 'Done']} value={tab} onChange={setTab} />
      {tab === 0 && list('Inbox', inbox)}
      {tab === 1 && <>{list('Today', todays)}{list('Upcoming', upcoming.slice(0, 5))}</>}
      {tab === 2 && list('Upcoming', upcoming)}
      {tab === 3 && list('Done', done.slice(0, 50))}
      <Panel pad={16}>
        <Row gap={12}>
          <Bot pose="capture" size={40} float={false} />
          <T v="Body/M" c="text/secondary" style={{ flex: 1 }}>Tap a to-do and give it a time to put it on your deck.</T>
        </Row>
      </Panel>
    </Screen>
  );
}
