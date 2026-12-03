import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { ChoiceSheet, DateSheet, Sheet, TimeSheet } from '@/components/Sheet';
import { end, KIND, lookOf } from '@/data/derive';
import { useStore } from '@/data/store';
import { addDays, dayKey, dur, hm, relDay } from '@/data/time';
import type { Kind } from '@/data/types';
import { shadow, useTheme } from '@/theme';
import { Bot, Button, Chip, Col, Icon, IconBtn, ListRow, NavBar, Panel, Row, Screen, SecHead, T, TaskRow, Ticks, Tile, textStyle } from '@/ui';

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c, dark } = useTheme();
  const it = useStore(s => s.items.find(i => i.id === id));
  const projects = useStore(s => s.projects);
  const sessions = useStore(s => s.sessions);
  const { updateItem, removeItem, toggleSubtask, addSubtask, toggleItem } = useStore.getState();
  const [sheet, setSheet] = useState<null | 'more' | 'time' | 'date' | 'dur' | 'project' | 'kind'>(null);
  const [newSub, setNewSub] = useState('');
  const [title, setTitle] = useState(it?.title || '');

  if (!it) return <Screen><NavBar /><T v="Body/L" c="text/secondary">This card is gone.</T></Screen>;
  const look = lookOf(it, projects);
  const proj = projects.find(p => p.id === it.projectId);
  const focused = sessions.filter(s => s.itemId === it.id).reduce((a, s) => a + s.minutes, 0);
  const subDone = it.subtasks.filter(s => s.done).length;
  const pct = it.done ? 1 : it.subtasks.length ? subDone / it.subtasks.length : Math.min(1, focused / it.duration);
  const when = it.start != null ? `${hm(it.start)}–${hm(end(it))}` : it.date ? relDay(it.date) : 'No time';
  const over = [proj?.name, `${KIND[it.kind]}${it.kind === 'focus' ? ' block' : ''}`, when].filter(Boolean).join(' · ');

  const del = () => Alert.alert('Delete this card?', it.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { removeItem(it.id); router.back(); } }]);
  const start = () => { useStore.getState().startFocus({ itemId: it.id }); router.replace('/focus'); };

  return (
    <Screen scroll gap={18} bottom={it.done ? <Button label="Mark as not done" variant="Secondary" full onPress={() => toggleItem(it.id)} /> : <Button label="Start focus" icon="play" full onPress={start} />}>
      <NavBar right={<IconBtn icon="more" onPress={() => setSheet('more')} />} />
      <Tile fam={look.fam} radius={36} style={[{ height: 200, alignItems: 'center', justifyContent: 'center' }, shadow(dark, dark ? 0.45 : 0.12, 12, 28)]}>
        <Bot pose={look.pose} shape={look.shape} trait={look.trait} size={160} tile />
      </Tile>
      <Col gap={8}>
        <T v="Overline" c="accent/text">{over}</T>
        <TextInput value={title} onChangeText={setTitle} onEndEditing={() => title.trim() && updateItem(it.id, { title: title.trim() })} multiline style={[textStyle('Heading/H1'), { color: c['text/primary'], padding: 0 }]} scrollEnabled={false} />
      </Col>
      <Row gap={8} wrap>
        <Chip label={dur(it.duration)} on onPress={() => setSheet('dur')} />
        <Chip label={proj?.name || 'No project'} onPress={() => setSheet('project')} />
        <Chip label={KIND[it.kind]} onPress={() => setSheet('kind')} />
        <Chip label={it.priority === 'high' ? 'High priority' : 'Normal priority'} on={it.priority === 'high'} onPress={() => updateItem(it.id, { priority: it.priority === 'high' ? 'normal' : 'high' })} />
      </Row>
      <Panel>
        <Row between>
          <T v="Label/M" c="text/secondary">Completion</T>
          <T v="Label/M" w={700}>{Math.round(pct * 100)}%</T>
        </Row>
        <Ticks n={30} done={Math.round(pct * 30)} h={24} />
        {focused ? <T v="Body/S" c="text/tertiary">{dur(focused)} focused on this card</T> : null}
      </Panel>
      <View>
        <SecHead title="Subtasks" action={it.subtasks.length ? `${subDone} of ${it.subtasks.length}` : undefined} />
        {it.subtasks.map(s => <TaskRow key={s.id} title={s.title} done={s.done} onToggle={() => toggleSubtask(it.id, s.id)} />)}
        <Row gap={12} style={{ minHeight: 56 }}>
          <View style={{ width: 28, alignItems: 'center' }}><Icon name="plus" size={18} c="text/tertiary" /></View>
          <TextInput value={newSub} onChangeText={setNewSub} placeholder="Add a subtask" placeholderTextColor={c['text/tertiary']} style={[textStyle('Body/L'), { flex: 1, color: c['text/primary'] }]} returnKeyType="done" onSubmitEditing={() => { if (newSub.trim()) { addSubtask(it.id, newSub.trim()); setNewSub(''); } }} blurOnSubmit={false} />
        </Row>
      </View>

      <Sheet open={sheet === 'more'} onClose={() => setSheet(null)} title="Card">
        <View>
          <ListRow icon="clock" title={it.start != null ? 'Change time' : 'Give it a time'} sub={it.start != null ? hm(it.start, { ampm: true }) : 'Put it on the deck'} onPress={() => setSheet('time')} />
          <ListRow icon="calendar" title="Change day" sub={it.date ? relDay(it.date) : 'No day'} onPress={() => setSheet('date')} />
          <ListRow icon="arrow-up-right" title="Move to tomorrow" onPress={() => { updateItem(it.id, { date: addDays(it.date || dayKey(), 1) }); setSheet(null); }} />
          {it.start != null ? <ListRow icon="inbox" title="Back to to-do" sub="Remove its time" onPress={() => { updateItem(it.id, { start: undefined }); setSheet(null); }} /> : null}
          <ListRow icon="check" title={it.done ? 'Mark as not done' : 'Mark done'} onPress={() => { toggleItem(it.id); setSheet(null); }} />
          <ListRow icon="trash-2" title="Delete" onPress={() => { setSheet(null); setTimeout(del, 300); }} />
        </View>
      </Sheet>
      <TimeSheet open={sheet === 'time'} value={it.start ?? 9 * 60} onClose={() => setSheet(null)} onSave={start => updateItem(it.id, { start, date: it.date || dayKey() })} />
      <DateSheet open={sheet === 'date'} value={it.date ? new Date(`${it.date}T12:00:00`) : new Date()} onClose={() => setSheet(null)} onSave={d => updateItem(it.id, { date: dayKey(d) })} />
      <ChoiceSheet open={sheet === 'dur'} title="Length" value={it.duration} onClose={() => setSheet(null)} options={[10, 15, 25, 30, 45, 50, 60, 90, 120].map(v => ({ label: dur(v), value: v }))} onPick={duration => updateItem(it.id, { duration })} />
      <ChoiceSheet open={sheet === 'project'} title="Project" value={it.projectId || ''} onClose={() => setSheet(null)} options={[{ label: 'No project', value: '' }, ...projects.filter(p => p.status !== 'done').map(p => ({ label: p.name, value: p.id }))]} onPick={v => updateItem(it.id, { projectId: v || undefined })} />
      <ChoiceSheet open={sheet === 'kind'} title="Kind" value={it.kind} onClose={() => setSheet(null)} options={(['focus', 'task', 'meeting', 'habit', 'reminder'] as Kind[]).map(k => ({ label: KIND[k], value: k }))} onPick={kind => updateItem(it.id, { kind })} />
    </Screen>
  );
}
