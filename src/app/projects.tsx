import { useShallow } from 'zustand/react/shallow';
import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { DateSheet, Sheet } from '@/components/Sheet';
import { focusIn, projectFam, weekDays } from '@/data/derive';
import { useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { dayKey, durShort, fromKey, MON_SHORT } from '@/data/time';
import type { BotColor, BotShape, BotTrait, Project } from '@/data/types';
import { useTheme } from '@/theme';
import { Bot, Button, Chip, Col, Icon, IconBtn, NavBar, Panel, Row, Screen, Segmented, T, Ticks, textStyle } from '@/ui';

const CAST: [BotShape, BotColor, BotTrait][] = [['sprout', 'green', 'leaf'], ['dash', 'blue', 'feet'], ['bloom', 'pink', 'petal'], ['ember', 'orange', 'antenna'], ['bean', 'amber', 'ears'], ['tile', 'coral', 'antenna'], ['spark', 'slate', 'orbit']];
const NAMES: Record<BotShape, string> = { boot: 'Boot', sprout: 'Sprout', dash: 'Dash', bloom: 'Bloom', ember: 'Ember', bean: 'Bean', tile: 'Tile', spark: 'Spark' };
export const botName = (p: Project) => NAMES[p.bot.shape];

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
          <T v="Overline" c="text/on-tile-2">{botName(p)} · project bot</T>
          <T v="Heading/H3" c="text/on-tile">{p.name}</T>
          <T v="Body/S" c="text/on-tile-2">{durShort(min)} this week · {done} of {items.length} blocks</T>
        </Col>
        <Bot shape={p.bot.shape} trait={p.bot.trait} size={80} tile />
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
  const status = (['active', 'someday', 'done'] as const)[tab];
  const list = projects.filter(p => p.status === status);
  const active = projects.filter(p => p.status === 'active');
  const add = () => {
    if (!name.trim()) return;
    const [shape, color, trait] = CAST[projects.length % CAST.length];
    const p = useStore.getState().addProject({ name: name.trim(), bot: { shape, color, trait }, due: due ? dayKey(due) : undefined });
    setAdding(false); setName(''); setDue(null);
    router.push({ pathname: '/project-bot', params: { id: p.id } });
  };
  return (
    <Screen scroll gap={16}>
      <NavBar title="Projects" right={<IconBtn icon="plus" onPress={() => setAdding(true)} />} />
      <Panel pad={14}>
        <Row gap={12}>
          <Row gap={2}>{(active.length ? active.slice(0, 3) : []).map(p => <Bot key={p.id} shape={p.bot.shape} color={p.bot.color} trait={p.bot.trait} size={40} float={false} />)}{!active.length ? <Bot pose="project" size={40} float={false} /> : null}</Row>
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Title/M">{active.length} active project{active.length === 1 ? '' : 's'}</T>
            <T v="Body/S" c="text/tertiary">Each one has its own bot</T>
          </Col>
          <Button label="Bots" variant="Secondary" size="M" onPress={() => router.push('/project-bot')} disabled={!projects.length} />
        </Row>
      </Panel>
      <Segmented items={['Active', 'Someday', 'Done']} value={tab} onChange={setTab} />
      {list.map(p => <ProjectCard key={p.id} p={p} />)}
      {!list.length ? (
        <Col gap={12} center style={{ paddingVertical: 24 }}>
          <Bot pose="project" size={120} />
          <T v="Body/L" c="text/secondary" align="center">{tab === 0 ? 'Projects group your blocks and get their own bot.' : 'Nothing here.'}</T>
          {tab === 0 ? <Button label="New project" onPress={() => setAdding(true)} /> : null}
        </Col>
      ) : null}
      <Sheet open={adding} onClose={() => setAdding(false)} title="New project">
        <TextInput value={name} onChangeText={setName} placeholder="Thesis" placeholderTextColor={c['text/tertiary']} autoFocus style={[textStyle('Heading/H3'), { color: c['text/primary'] }]} />
        <Row gap={8}><Chip label={due ? `Due ${due.getDate()} ${MON_SHORT[due.getMonth()]}` : 'Add a due date'} on={!!due} onPress={() => setDueOpen(true)} /></Row>
        <Button label="Create and pick its bot" full onPress={add} disabled={!name.trim()} />
        <DateSheet open={dueOpen} value={due || new Date()} onClose={() => setDueOpen(false)} onSave={setDue} title="Due date" />
      </Sheet>
    </Screen>
  );
}
