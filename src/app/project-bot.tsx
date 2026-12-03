import { useShallow } from 'zustand/react/shallow';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { botHex } from '@/ui/Art';
import { famOfColor } from '@/data/derive';
import { useStore } from '@/data/store';
import type { BotColor, BotShape, BotTrait } from '@/data/types';
import { shadow, softShadow, useTheme } from '@/theme';
import { Bot, Button, Chip, Col, NavBar, Press, Row, Screen, SecHead, T, Tile, selectH } from '@/ui';

const SHAPES: BotShape[] = ['boot', 'sprout', 'dash', 'bloom', 'ember', 'bean', 'tile', 'spark'];
const COLS: BotColor[] = ['green', 'blue', 'pink', 'orange', 'amber', 'coral', 'slate', 'theme'];
const TRAITS: [BotTrait, string][] = [['leaf', 'Leaf'], ['antenna', 'Antenna'], ['feet', 'Feet'], ['petal', 'Petal'], ['ears', 'Ears'], ['orbit', 'Orbit']];
const NAMES: Record<BotShape, string> = { boot: 'Boot', sprout: 'Sprout', dash: 'Dash', bloom: 'Bloom', ember: 'Ember', bean: 'Bean', tile: 'Tile', spark: 'Spark' };

export default function ProjectBot() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { c, dark } = useTheme();
  const projects = useStore(useShallow(s => s.projects.filter(p => p.status !== 'done')));
  const [pid, setPid] = useState(id || projects[0]?.id);
  const p = projects.find(x => x.id === pid);
  const [bot, setBot] = useState(p?.bot);
  const pick = (nid: string) => { setPid(nid); setBot(projects.find(x => x.id === nid)?.bot); };
  if (!p || !bot) return <Screen><NavBar title="Project bot" /><T v="Body/L" c="text/secondary">Create a project first.</T></Screen>;
  const save = () => { useStore.getState().updateProject(p.id, { bot }); router.back(); };
  return (
    <Screen scroll gap={18} bottom={<Button label={`Save ${NAMES[bot.shape]}`} full onPress={save} />}>
      <NavBar title="Project bot" right={<T v="Label/M" onPress={save} suppressHighlighting style={{ width: 44, textAlign: 'right' }}>Done</T>} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {projects.map(x => <Chip key={x.id} label={x.name} on={x.id === pid} onPress={() => pick(x.id)} />)}
      </ScrollView>
      <Tile fam={famOfColor(bot.color)} radius={40} style={[{ height: 236, gap: 4, alignItems: 'center', justifyContent: 'center' }, shadow(dark, dark ? 0.5 : 0.12, 14, 32)]}>
        <Bot shape={bot.shape} trait={bot.trait} size={160} tile />
        <T v="Title/M" c="text/on-tile">{NAMES[bot.shape]} · {p.name}</T>
      </Tile>
      <Col gap={10}>
        <SecHead title="Colour" action="One per bot" />
        <Row between>
          {COLS.map(col => (
            <Press key={col} onPress={() => { selectH(); setBot({ ...bot, color: col }); }} haptic={false} style={{ width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', borderWidth: col === bot.color ? 2 : 0, borderColor: c['text/primary'] }}>
              <View style={{ width: col === bot.color ? 28 : 32, height: col === bot.color ? 28 : 32, borderRadius: 999, backgroundColor: botHex(col, dark) }} />
            </Press>
          ))}
        </Row>
      </Col>
      <Col gap={10}>
        <SecHead title="Shape" />
        {[0, 4].map(i => (
          <Row key={i} gap={10}>
            {SHAPES.slice(i, i + 4).map(s => (
              <Press key={s} onPress={() => { selectH(); setBot({ ...bot, shape: s }); }} haptic={false} style={[{ flex: 1, height: 80, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: c['surface/raised'], borderWidth: s === bot.shape ? 2 : 0, borderColor: c['text/primary'] }, softShadow(dark)]}>
                <Bot shape={s} color={bot.color} trait={bot.trait} size={56} float={false} />
              </Press>
            ))}
          </Row>
        ))}
      </Col>
      <Col gap={10}>
        <SecHead title="Trait" />
        <Row gap={8} wrap>{TRAITS.map(([k, l]) => <Chip key={k} label={l} on={bot.trait === k} onPress={() => setBot({ ...bot, trait: k })} />)}</Row>
      </Col>
    </Screen>
  );
}
