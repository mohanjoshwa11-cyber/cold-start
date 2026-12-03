import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { Children, useState } from 'react';
import { Alert, Share, View } from 'react-native';

import { ChoiceSheet } from '@/components/Sheet';
import { useStore } from '@/data/store';
import { dur } from '@/data/time';
import type { Appearance } from '@/data/types';
import { loadSample } from '@/services/sample';
import { useSync } from '@/services/sync';
import { Bot, Col, Divider, ListRow, NavBar, Panel, Row, Screen, Segmented, T, Toggle } from '@/ui';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Col gap={8}>
      <T v="Overline" c="text/tertiary">{title}</T>
      <Panel pad={[4, 16]} gap={0}>{Children.toArray(children).flatMap((ch, i) => (i ? [<Divider key={'d' + i} />, ch] : [ch]))}</Panel>
    </Col>
  );
}

export default function Settings() {
  const s = useStore(st => st.settings);
  const syncEmail = useSync(st => st.email);
  const set = useStore(st => st.set);
  const [sheet, setSheet] = useState<null | 'block' | 'break'>(null);
  const modes: Appearance[] = ['system', 'light', 'dark'];

  const exportData = async () => {
    const { items, sessions, habits, projects, reminders, settings } = useStore.getState();
    const json = JSON.stringify({ app: 'cold-start', version: 1, exportedAt: new Date().toISOString(), items, sessions, habits, projects, reminders: reminders.map(r => ({ ...r, notificationIds: [] })), settings });
    await Clipboard.setStringAsync(json);
    Share.share({ message: json, title: 'Cold Start data' });
  };
  const importData = async () => {
    try {
      const txt = await Clipboard.getStringAsync();
      const d = JSON.parse(txt);
      if (d.app !== 'cold-start') throw new Error('not ours');
      Alert.alert('Replace everything with the copied data?', `${d.items?.length ?? 0} cards, ${d.sessions?.length ?? 0} sessions, ${d.habits?.length ?? 0} habits.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', style: 'destructive', onPress: () => useStore.getState().importAll(d) },
      ]);
    } catch {
      Alert.alert('Nothing to import', 'Copy a Cold Start export first (Settings › Export my data on the other phone).');
    }
  };
  const erase = () => Alert.alert('Erase all data?', syncEmail ? 'Cards, sessions, habits, projects and settings are deleted from this phone and from your synced account. This cannot be undone.' : 'Cards, sessions, habits, projects and settings are deleted from this phone. This cannot be undone.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Erase', style: 'destructive', onPress: () => { useStore.getState().resetAll(); router.replace('/welcome'); } },
  ]);

  return (
    <Screen scroll gap={20}>
      <NavBar title="Settings" />
      <Panel tile="orange" pad={16}>
        <Row gap={12}>
          <Bot pose="settings" size={80} tile />
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Title/M" c="text/on-tile">Make it yours</T>
            <T v="Body/S" c="text/on-tile-2">Theme, sounds and how Cold Start nudges you</T>
          </Col>
        </Row>
      </Panel>
      <Col gap={8}>
        <T v="Overline" c="text/tertiary">Appearance</T>
        <Panel pad={[12, 16]} gap={4}>
          <Segmented items={['System', 'Light', 'Dark']} value={modes.indexOf(s.appearance)} onChange={i => set({ appearance: modes[i] })} />
          <ListRow icon="vibrate" title="Haptics" right={<Toggle on={s.haptics} onChange={haptics => set({ haptics })} />} h={52} />
          <Divider />
          <ListRow icon="sparkles" title="Reduce motion" sub="Loops stop, fades stay." right={<Toggle on={s.reduceMotion} onChange={reduceMotion => set({ reduceMotion })} />} h={60} />
        </Panel>
      </Col>
      <Group title="Focus">
        <ListRow key="b" icon="timer" title="Default block" right={dur(s.defaultBlock)} chev h={52} onPress={() => setSheet('block')} />
        <ListRow key="r" icon="coffee" title="Break length" right={dur(s.breakLength)} chev h={52} onPress={() => setSheet('break')} />
        <ListRow key="s" icon="music" title="Focus sound" chev h={52} onPress={() => router.push('/sounds')} />
        <ListRow key="a" icon="circle-play" title="Auto-start next block" right={<Toggle on={s.autoStartNext} onChange={autoStartNext => set({ autoStartNext })} />} h={52} />
      </Group>
      <Group title="Account">
        <ListRow key="sy" icon="cloud" title="Sync and backup" sub={syncEmail ? `Signed in as ${syncEmail}` : 'Sign in to back up and use on more devices'} chev h={60} onPress={() => router.push('/account')} />
      </Group>
      <Group title="Data">
        <ListRow key="e" icon="download" title="Export my data" sub="Copies a backup and opens Share" chev h={56} onPress={exportData} />
        <ListRow key="i" icon="upload" title="Import from clipboard" sub="Restore a backup" chev h={56} onPress={importData} />
        <ListRow key="s" icon="sparkles" title="Load a sample month" sub="See every screen filled in" chev h={56} onPress={() => Alert.alert('Add sample data?', 'Adds three projects, today’s deck, a month of focus and habits. You can erase it later.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Add', onPress: () => { loadSample(); router.replace('/'); } }])} />
        <ListRow key="d" icon="trash-2" title="Erase all data" chev h={52} onPress={erase} />
      </Group>
      <View style={{ paddingBottom: 8 }}>
        <T v="Body/S" c="text/tertiary" align="center">Cold Start 1.0 · icons: Lucide · bots: Boot and the project crew</T>
      </View>
      <ChoiceSheet open={sheet === 'block'} title="Default block" value={s.defaultBlock} onClose={() => setSheet(null)} options={[25, 30, 45, 50, 60, 90].map(v => ({ label: dur(v), value: v }))} onPick={defaultBlock => set({ defaultBlock })} />
      <ChoiceSheet open={sheet === 'break'} title="Break length" value={s.breakLength} onClose={() => setSheet(null)} options={[5, 10, 15, 20].map(v => ({ label: dur(v), value: v }))} onPick={breakLength => set({ breakLength })} />
    </Screen>
  );
}
