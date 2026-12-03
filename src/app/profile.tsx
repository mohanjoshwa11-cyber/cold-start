import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { ChoiceSheet } from '@/components/Sheet';
import { useProgress } from '@/data/hooks';
import { useStore } from '@/data/store';
import { MONTHS } from '@/data/time';
import { useTheme } from '@/theme';
import { Badge, Col, Divider, IconBtn, ListRow, NavBar, Panel, Row, Screen, Stat, T, WarmFill, textStyle } from '@/ui';

export default function Profile() {
  const { c } = useTheme();
  const s = useStore(st => st.settings);
  const set = useStore(st => st.set);
  const { totalMin, streak, sparks, badges } = useProgress();
  const [goalOpen, setGoalOpen] = useState(false);
  const since = new Date(s.since);
  const initials = (s.name || 'You').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  const earned = badges.filter(b => b.earned);
  const onCount = [s.integrations.appleCalendar, s.integrations.focusSync].filter(Boolean).length;
  return (
    <Screen scroll gap={18}>
      <NavBar title="Profile" right={<IconBtn icon="settings" onPress={() => router.push('/settings')} />} />
      <Col gap={10} center>
        <View style={{ width: 88, height: 88, borderRadius: 999, padding: 2, overflow: 'hidden' }}>
          <WarmFill />
          <View style={{ flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: c['surface/raised'] }}>
            <T v="Heading/H2">{initials}</T>
          </View>
        </View>
        <TextInput value={s.name} onChangeText={name => set({ name })} placeholder="Your name" placeholderTextColor={c['text/tertiary']} style={[textStyle('Heading/H2'), { color: c['text/primary'], textAlign: 'center', minWidth: 200 }]} />
        <T v="Body/S" c="text/tertiary">Focusing since {MONTHS[since.getMonth()]} {since.getFullYear()}</T>
      </Col>
      <Row gap={10}>
        <Stat value={`${Math.round(totalMin / 60)} h`} label="Focused" />
        <Stat value={String(streak)} label="Streak" tile="orange" />
        <Stat value={sparks.toLocaleString()} label="Sparks" />
      </Row>
      <Panel pad={16} gap={12} onPress={() => router.push('/rewards')}>
        <Row between>
          <T v="Label/M" c="text/secondary">Achievements</T>
          <T v="Label/S" c="accent/text">{earned.length} of {badges.length}</T>
        </Row>
        <Row between>
          {badges.slice(0, 5).map(b => <View key={b.key} style={{ opacity: b.earned ? 1 : 0.3 }}><Badge k={b.earned ? b.key : 'streak120'} size={56} id={'p' + b.key} /></View>)}
        </Row>
      </Panel>
      <Panel pad={[4, 16]} gap={0}>
        <ListRow icon="target" title="Daily goal" right={`${s.goalHours} h`} chev h={52} onPress={() => setGoalOpen(true)} />
        <Divider />
        <ListRow icon="bell" title="Notifications" chev h={52} onPress={() => router.push('/notifications')} />
        <Divider />
        <ListRow icon="link" title="Integrations" right={`${onCount} on`} chev h={52} onPress={() => router.push('/integrations')} />
        <Divider />
        <ListRow icon="settings" title="Settings" chev h={52} onPress={() => router.push('/settings')} />
      </Panel>
      <ChoiceSheet open={goalOpen} title="Daily goal" value={s.goalHours} onClose={() => setGoalOpen(false)} options={[1, 2, 3, 4, 5, 6, 8].map(h => ({ label: `${h} h`, value: h }))} onPick={goalHours => set({ goalHours })} />
    </Screen>
  );
}
