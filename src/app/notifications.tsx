import { View } from 'react-native';

import { useStore } from '@/data/store';
import type { Settings } from '@/data/types';
import { ensurePermission } from '@/services/notify';
import { useTheme } from '@/theme';
import { Glyph, Chip, Col, Divider, Icon, ListRow, NavBar, Panel, Press, Row, Screen, SecHead, T, Toggle } from '@/ui';

function Preview({ kind, on, onPress }: { kind: Settings['notifyStyle']; on: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const label = { lock: 'Lock screen', badge: 'Badge', banner: 'Banner' }[kind];
  return (
    <Press onPress={onPress} style={{ flex: 1, gap: 10, alignItems: 'center', padding: 8, borderRadius: 20, borderWidth: on ? 1.5 : 1, borderColor: on ? c['accent/500'] : c['line/subtle'] }}>
      <View style={{ alignSelf: 'stretch', height: 116, borderRadius: 16, padding: 8, gap: 8, backgroundColor: c['bg/base'], borderWidth: 1, borderColor: c['line/subtle'], alignItems: kind === 'banner' ? 'stretch' : 'center', justifyContent: kind === 'badge' ? 'center' : kind === 'lock' ? 'space-between' : 'flex-start' }}>
        {kind === 'lock' ? <><T v="Numeric/M">9:41</T><Row gap={4} style={{ alignSelf: 'stretch', height: 20, borderRadius: 6, paddingHorizontal: 6, backgroundColor: c['surface/raised'] }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c['accent/500'] }} /><View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: c['line/strong'] }} /></Row></> : null}
        {kind === 'badge' ? (
          <View style={{ width: 48, height: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c['surface/raised'] }}>
            <Icon name="layers" size={22} />
            <View style={{ position: 'absolute', top: -8, right: -8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: c['accent/500'] }}><T v="Label/S" w={700} c="accent/on">3</T></View>
          </View>
        ) : null}
        {kind === 'banner' ? <Row gap={6} style={{ height: 28, borderRadius: 8, paddingHorizontal: 8, backgroundColor: c['surface/raised'] }}><View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c['accent/500'] }} /><View style={{ width: 44, height: 4, borderRadius: 2, backgroundColor: c['line/strong'] }} /></Row> : null}
      </View>
      <Row gap={4}>{on ? <Icon name="check" size={14} c="accent/500" /> : null}<T v="Label/S" c={on ? 'text/primary' : 'text/secondary'}>{label}</T></Row>
    </Press>
  );
}

export default function Notifications() {
  const s = useStore(st => st.settings);
  const set = useStore(st => st.set);
  const n = s.notify;
  const tog = (k: keyof Settings['notify']) => async (v: boolean) => { if (v) await ensurePermission(); set({ notify: { ...n, [k]: v } }); };
  return (
    <Screen scroll gap={20}>
      <NavBar title="Notifications" />
      <Panel pad={14}>
        <Row gap={12}>
          <Glyph icon="bell-ring" size={80} />
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Title/M">Gentle by default</T>
            <T v="Body/S" c="text/tertiary">Nudges stay quiet while a block is running.</T>
          </Col>
        </Row>
      </Panel>
      <Col gap={10}>
        <T v="Overline" c="text/tertiary">Style</T>
        <Row gap={10}>{(['lock', 'badge', 'banner'] as const).map(k => <Preview key={k} kind={k} on={s.notifyStyle === k} onPress={() => set({ notifyStyle: k })} />)}</Row>
        <T v="Body/S" c="text/tertiary">iOS decides the final look. Change it in iOS Settings › Notifications › Expo Go.</T>
      </Col>
      <Panel pad={[4, 16]} gap={0}>
        <ListRow title="Block starts" right={<Toggle on={n.blockStarts} onChange={tog('blockStarts')} />} h={52} />
        <Divider />
        <ListRow title="5 min before a block" right={<Toggle on={n.beforeBlock} onChange={tog('beforeBlock')} />} h={52} />
        <Divider />
        <ListRow title="Streak at risk" right={<Toggle on={n.streakRisk} onChange={tog('streakRisk')} />} h={52} />
        <Divider />
        <ListRow title="Daily report · 9 PM" right={<Toggle on={n.dailyReport} onChange={tog('dailyReport')} />} h={52} />
        <Divider />
        <ListRow title="Weekly report · Sunday" right={<Toggle on={n.weeklyReport} onChange={tog('weeklyReport')} />} h={52} />
      </Panel>
      <Col gap={10}>
        <SecHead title="Voice nudges" />
        <Panel pad={16}>
          <ListRow icon="mic" title="Spoken nudges" sub="“Time to start your next block”" right={<Toggle on={s.voice.on} onChange={on => set({ voice: { ...s.voice, on } })} />} h={60} />
          <Row gap={8}>{(['calm', 'brisk', 'whisper'] as const).map(v => <Chip key={v} label={v[0].toUpperCase() + v.slice(1)} on={s.voice.style === v} onPress={() => set({ voice: { ...s.voice, style: v } })} />)}</Row>
        </Panel>
      </Col>
    </Screen>
  );
}
