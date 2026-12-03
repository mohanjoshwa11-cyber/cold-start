import { useShallow } from 'zustand/react/shallow';
import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { ColorPicker } from '@/components/ColorPicker';
import { DateSheet, Sheet } from '@/components/Sheet';
import { focusIn, projectFam, weekDays } from '@/data/derive';
import { useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { dayKey, durShort, fromKey, MON_SHORT } from '@/data/time';
import type { Project, ProjectColor } from '@/data/types';
import { useTheme } from '@/theme';
import { Button, Chip, Col, Glyph, Icon, IconBtn, NavBar, Panel, Row, Screen, Segmented, T, Ticks, textStyle } from '@/ui';

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]!.toUpperCase()).join('');

function ProjectCard({ p }: { p: Project }) {
  const items = useStore(useShallow(s => s.items.filter(i => i.projectId === p.id)));
  const sessions = useStore(s => s.sessions);
  const { today } = useToday();
  const wk = weekDays(today);
  const min = focusIn(sessions, wk[0], wk[6]).filter(s => s.projectId === p.id).reduce((a, s) => a + s.minutes, 0);
  const done = items.filter(i => i.done).length;
  const next = items.filter(i => !i.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.start ?? 1e4) - (b.start ?? 1e4))[0];
  const due = p.due ? `Due ${fromKey(p.due).getDate()} ${MON_SHORT[fromKey(p.due).getMonth()]}` : 'No date';
  return (
    <Panel tile={projectFam(p)} pad={20} gap={12} onPress={() => router.push({ pathname: '/project/[id]', params: { id: p.id } })}>
      <Row gap={12}>
        <Col gap={4} style={{ flex: 1 }}>
          <T v="Overline" c="text/on-tile-2">Project</T>
          <T v="Heading/H3" c="text/on-tile">{p.name}</T>
          <T v="Body/S" c="text/on-tile-2">{durShort(min)} this week · {done} of {items.length} blocks</T>
        </Col>
        <View style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.32)' }}>
          <T v="Title/M" c="text/on-tile">{initials(p.name)}</T>
        </View>
      </Row>
      {items.length ? <Ticks n={Math.min(30, items.length)} done={Math.round((done / items.length) * Math.min(30, items.length))} h={16} tile gap={items.length < 12 ? 6 : undefined} /> : null}
      <Row between>
        <Row gap={6} style={{ flex: 1 }}><Icon name="arrow-up-right" size={14} c="text/on-tile" /><T v="Label/S" c="text/on-tile" numberOfLines={1}>{next ? `Next · ${next.title}` : 'Add the next step'}</T></Row>
        <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 999, justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.24)' }}><T v="Label/S" c="text/on-tile">{due}</T></View>
      </Row>
    </Panel>
  );
}

export default function Projects() {
  const { c } = useTheme();
  const projects = useStore(s => s.projects);
  const [tab, setTab] = useState(0);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [due, setDue] = useState<Date | null>(null);
  const [dueOpen, setDueOpen] = useState(false);
  const [color, setColor] = useState<ProjectColor>('orange');
  const status = (['active', 'someday', 'done'] as const)[tab];
  const list = projects.filter(p => p.status === status);
  const active = projects.filter(p => p.status === 'active');
  const add = () => {
    if (!name.trim()) return;
    const p = useStore.getState().addProject({ name: name.trim(), color, due: due ? dayKey(due) : undefined });
    setAdding(false); setName(''); setDue(null);
    router.push({ pathname: '/project/[id]', params: { id: p.id } });
  };
  return (
    <Screen scroll gap={16}>
      <NavBar title="Projects" right={<IconBtn icon="plus" onPress={() => setAdding(true)} />} />
      <Row gap={10}>
        <Panel pad={16} gap={2} style={{ flex: 1 }}><T v="Numeric/L">{active.length}</T><T v="Body/S" c="text/tertiary">Active</T></Panel>
        <Panel pad={16} gap={2} style={{ flex: 1 }}><T v="Numeric/L">{projects.filter(p => p.status === 'done').length}</T><T v="Body/S" c="text/tertiary">Finished</T></Panel>
      </Row>
      <Segmented items={['Active', 'Someday', 'Done']} value={tab} onChange={setTab} />
      {list.map(p => <ProjectCard key={p.id} p={p} />)}
      {!list.length ? (
        <Col gap={12} center style={{ paddingVertical: 24 }}>
          <Glyph icon="folder" size={120} />
          <T v="Body/L" c="text/secondary" align="center">{tab === 0 ? 'Projects group your blocks so you can see where the time goes.' : 'Nothing here.'}</T>
          {tab === 0 ? <Button label="New project" onPress={() => setAdding(true)} /> : null}
        </Col>
      ) : null}
      <Sheet open={adding} onClose={() => setAdding(false)} title="New project">
        <TextInput value={name} onChangeText={setName} placeholder="Thesis" placeholderTextColor={c['text/tertiary']} autoFocus style={[textStyle('Heading/H3'), { color: c['text/primary'] }]} />
        <Row gap={8}><Chip label={due ? `Due ${due.getDate()} ${MON_SHORT[due.getMonth()]}` : 'Add a due date'} on={!!due} onPress={() => setDueOpen(true)} /></Row>
        <ColorPicker value={color} onChange={setColor} />
        <Button label="Create project" full onPress={add} disabled={!name.trim()} />
        <DateSheet open={dueOpen} value={due || new Date()} onClose={() => setDueOpen(false)} onSave={setDue} title="Due date" />
      </Sheet>
    </Screen>
  );
}
