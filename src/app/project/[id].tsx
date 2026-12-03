import { useShallow } from 'zustand/react/shallow';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { DateSheet } from '@/components/Sheet';
import { projectColor, projectFam } from '@/data/derive';
import { ColorPicker } from '@/components/ColorPicker';
import { useStore } from '@/data/store';
import { dayKey, durShort, fromKey, hm, MON_SHORT, relDay } from '@/data/time';
import { shadow, useTheme } from '@/theme';
import { Button, Dots, Chip, Col, IconBtn, NavBar, Row, Screen, SecHead, Segmented, T, TaskRow, Tile, textStyle } from '@/ui';

export default function ProjectDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c, dark } = useTheme();
  const p = useStore(s => s.projects.find(x => x.id === id));
  const items = useStore(useShallow(s => s.items.filter(i => i.projectId === id)));
  const sessions = useStore(s => s.sessions);
  const { updateProject, removeProject, toggleItem } = useStore.getState();
  const [name, setName] = useState(p?.name || '');
  const [dueOpen, setDueOpen] = useState(false);
  if (!p) return <Screen><NavBar /><T v="Body/L" c="text/secondary">This project is gone.</T></Screen>;
  const min = sessions.filter(s => s.projectId === p.id).reduce((a, s) => a + s.minutes, 0);
  const open = items.filter(i => !i.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'));
  const done = items.filter(i => i.done);
  const del = () => Alert.alert('Delete project?', 'Its blocks stay, without a project.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { removeProject(p.id); router.back(); } }]);
  const meta = (i: (typeof items)[number]) => (i.start != null && i.date ? `${relDay(i.date)} ${hm(i.start)}` : i.date ? relDay(i.date) : '');
  return (
    <Screen scroll gap={18} bottom={<Button label="Add a block" icon="plus" full onPress={() => router.push({ pathname: '/add', params: { text: ` #${p.name.split(' ')[0].toLowerCase()}`, mode: 'focus' } })} />}>
      <NavBar right={<IconBtn icon="trash-2" onPress={del} />} />
      <Tile fam={projectFam(p)} radius={36} style={[{ height: 180, padding: 22, justifyContent: 'space-between' }, shadow(dark, dark ? 0.45 : 0.12, 12, 28)]}>
        <T v="Overline" c="text/on-tile-2">Focused on this project</T>
        <Row gap={8} style={{ alignItems: 'flex-end' }}>
          <Dots value={String(Math.floor(min / 60))} h={72} c="text/on-tile" />
          <T v="Label/M" c="text/on-tile-2" style={{ marginBottom: 6 }}>h {min % 60}m · {done.length} of {items.length} done</T>
        </Row>
      </Tile>
      <TextInput value={name} onChangeText={setName} onEndEditing={() => name.trim() && updateProject(p.id, { name: name.trim() })} style={[textStyle('Heading/H1'), { color: c['text/primary'], padding: 0 }]} />
      <Row gap={8} wrap>
        <Chip label={durShort(min) + ' focused'} on />
        <Chip label={p.due ? `Due ${fromKey(p.due).getDate()} ${MON_SHORT[fromKey(p.due).getMonth()]}` : 'Add due date'} onPress={() => setDueOpen(true)} />
      </Row>
      <ColorPicker value={projectColor(p) ?? 'orange'} onChange={color => updateProject(p.id, { color })} />
      <Segmented items={['Active', 'Someday', 'Done']} value={['active', 'someday', 'done'].indexOf(p.status)} onChange={i => updateProject(p.id, { status: (['active', 'someday', 'done'] as const)[i] })} />
      <View>
        <SecHead title={`Open · ${open.length}`} />
        {open.map(i => <TaskRow key={i.id} title={i.title} meta={meta(i)} done={false} onToggle={() => toggleItem(i.id)} onPress={() => router.push({ pathname: '/item/[id]', params: { id: i.id } })} />)}
        {!open.length ? <T v="Body/M" c="text/tertiary" style={{ paddingVertical: 12 }}>No open blocks.</T> : null}
      </View>
      {done.length ? (
        <Col>
          <SecHead title={`Done · ${done.length}`} />
          {done.slice(-10).map(i => <TaskRow key={i.id} title={i.title} done onToggle={() => toggleItem(i.id)} />)}
        </Col>
      ) : null}
      <DateSheet open={dueOpen} value={p.due ? fromKey(p.due) : new Date()} onClose={() => setDueOpen(false)} onSave={d => updateProject(p.id, { due: dayKey(d) })} title="Due date" />
    </Screen>
  );
}
