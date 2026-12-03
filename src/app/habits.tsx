import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { ChoiceSheet, Sheet } from '@/components/Sheet';
import { useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { addDays } from '@/data/time';
import type { Habit } from '@/data/types';
import { weekDays } from '@/data/derive';
import { useTheme } from '@/theme';
import { Glyph, Button, Chip, Col, Dots, Icon, IconBtn, NavBar, Panel, Press, Row, Screen, T, Ticks, WarmFill, successH, textStyle } from '@/ui';

const ICONS = ['sprout', 'book-open', 'dumbbell', 'droplets', 'notebook-pen', 'moon-star', 'sun', 'coffee', 'music', 'target'];

export function habitStreak(h: Habit, today: string) {
  let k = h.checks.includes(today) ? today : addDays(today, -1), n = 0;
  while (h.checks.includes(k)) { n++; k = addDays(k, -1); }
  return n;
}

function HabitRow({ h, today, week, onEdit }: { h: Habit; today: string; week: string[]; onEdit: () => void }) {
  const { c } = useTheme();
  const toggle = useStore(s => s.toggleHabit);
  const done = h.checks.includes(today);
  const st = habitStreak(h, today);
  const weekCount = week.filter(d => h.checks.includes(d)).length;
  const sub = h.perWeek < 7 ? `${weekCount} of ${h.perWeek} this week` : st ? `${st}-day streak` : 'Start today';
  return (
    <Press onPress={() => { if (!done) successH(); toggle(h.id); }} onLongPress={onEdit} haptic={false} scaleTo={0.99} style={{ height: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? c['tile/green/core'] : c['accent/soft'] }}>
        <Icon name={done ? 'check' : h.icon} size={20} c={done ? 'text/on-tile' : 'text/primary'} />
      </View>
      <Col gap={2} style={{ flex: 1 }}>
        <T v="Body/L" numberOfLines={1}>{h.title}</T>
        <T v="Body/S" c="text/tertiary">{sub}</T>
      </Col>
      <Row gap={6}>
        {week.map(d => {
          const on = h.checks.includes(d), isT = d === today, fut = d > today;
          return (
            <View key={d} style={{ width: 12, height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: on && !isT ? c['heat/2'] : 'transparent', borderWidth: on ? 0 : 1, borderColor: fut ? c['line/subtle'] : c['line/strong'] }}>
              {on && isT ? <WarmFill /> : null}
            </View>
          );
        })}
      </Row>
    </Press>
  );
}

export default function Habits() {
  const { c } = useTheme();
  const habits = useStore(s => s.habits);
  const { addHabit, updateHabit, removeHabit } = useStore.getState();
  const { today } = useToday();
  const week = weekDays(today);
  const [edit, setEdit] = useState<Habit | 'new' | null>(null);
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('sprout');
  const [per, setPer] = useState(7);
  const [perOpen, setPerOpen] = useState(false);
  const done = habits.filter(h => h.checks.includes(today)).length;
  // month completion: checks / possible
  const monthStart = today.slice(0, 8) + '01';
  const dayN = Number(today.slice(8));
  const possible = habits.reduce((a, h) => a + Math.min(dayN, Math.ceil((dayN * h.perWeek) / 7)), 0);
  const got = habits.reduce((a, h) => a + h.checks.filter(d => d >= monthStart && d <= today).length, 0);
  const open = (h: Habit | 'new') => { setEdit(h); setTitle(h === 'new' ? '' : h.title); setIcon(h === 'new' ? 'sprout' : h.icon); setPer(h === 'new' ? 7 : h.perWeek); };
  const save = () => {
    if (!title.trim()) return;
    if (edit === 'new') addHabit({ title: title.trim(), icon, perWeek: per });
    else if (edit) updateHabit(edit.id, { title: title.trim(), icon, perWeek: per });
    setEdit(null);
  };
  return (
    <Screen scroll gap={18}>
      <NavBar title="Habits" right={<IconBtn icon="plus" onPress={() => open('new')} />} />
      <Panel tile="green" pad={20}>
        <Row gap={12}>
          <Col gap={6} style={{ flex: 1 }}>
            <T v="Overline" c="text/on-tile-2">Habits · today</T>
            <Row gap={8} align="flex-end"><Dots value={String(done)} h={48} c="text/on-tile" /><T v="Title/M" c="text/on-tile-2">of {habits.length} today</T></Row>
            <T v="Body/S" c="text/on-tile-2">{possible ? `${Math.round((got / possible) * 100)}% this month` : 'Add your first habit'}</T>
          </Col>
          <Glyph icon="repeat" size={80} tile />
        </Row>
        {habits.length ? <Ticks n={habits.length} done={done} h={20} tw={Math.max(8, Math.min(40, 280 / habits.length - 8))} tile /> : null}
      </Panel>
      <Row between>
        <T v="Label/M" c="text/secondary">This week · tap to check, hold to edit</T>
        <Row gap={6}>{'MTWTFSS'.split('').map((d, i) => <View key={i} style={{ width: 12, alignItems: 'center' }}><T v="Body/S" c="text/tertiary">{d}</T></View>)}</Row>
      </Row>
      <View>
        {habits.map(h => <HabitRow key={h.id} h={h} today={today} week={week} onEdit={() => open(h)} />)}
        {!habits.length ? <Button label="Add a habit" variant="Secondary" full onPress={() => open('new')} /> : null}
      </View>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit === 'new' ? 'New habit' : 'Edit habit'}>
        <TextInput value={title} onChangeText={setTitle} placeholder="Meditate · 10 min" placeholderTextColor={c['text/tertiary']} autoFocus style={[textStyle('Heading/H3'), { color: c['text/primary'] }]} />
        <Row gap={8} wrap>
          {ICONS.map(i => (
            <Press key={i} onPress={() => setIcon(i)} style={{ width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: icon === i ? c['accent/lime'] : c['accent/soft'] }}>
              <Icon name={i} size={20} c={icon === i ? '#161616' : 'text/primary'} />
            </Press>
          ))}
        </Row>
        <Row gap={8} wrap>
          <Chip label={per === 7 ? 'Every day' : `${per} times a week`} on onPress={() => setPerOpen(true)} />
        </Row>
        <Button label="Save" full onPress={save} disabled={!title.trim()} />
        {edit && edit !== 'new' ? <Button label="Delete habit" variant="Ghost" full onPress={() => Alert.alert('Delete habit?', edit.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { removeHabit(edit.id); setEdit(null); } }])} /> : null}
        <ChoiceSheet open={perOpen} onClose={() => setPerOpen(false)} title="How often" value={per} options={[7, 6, 5, 4, 3, 2, 1].map(v => ({ label: v === 7 ? 'Every day' : `${v}× a week`, value: v }))} onPick={setPer} />
      </Sheet>
    </Screen>
  );
}
