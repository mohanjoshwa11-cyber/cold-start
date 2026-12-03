import { router } from 'expo-router';
import { Alert, View } from 'react-native';

import { useProgress } from '@/data/hooks';
import { useStore } from '@/data/store';
import { shadow, useTheme } from '@/theme';
import { Badge, Glyph, Button, Col, Divider, Icon, IconBtn, ListRow, NavBar, Panel, Press, Row, Screen, SecHead, T, Ticks, successH } from '@/ui';

export const SHOP = [
  { key: 'pack-nature', title: 'Ocean, wind & café', sub: 'Sound pack', icon: 'audio-lines', cost: 300 },
] as const;

export default function Rewards() {
  const { c, dark } = useTheme();
  const { sparks, badges, streak } = useProgress();
  const s = useStore(st => st.settings);
  const next = badges.find(b => !b.earned && b.key.startsWith('streak'));
  const nextN = next ? parseInt(next.key.replace('streak', ''), 10) : 0;
  const buy = (k: (typeof SHOP)[number]) => {
    if (s.unlocks.includes(k.key)) return;
    if (sparks < k.cost) { Alert.alert('Not enough sparks yet', `You need ${k.cost - sparks} more. Focus and finished blocks earn sparks.`); return; }
    Alert.alert(`Spend ${k.cost} sparks?`, k.title, [{ text: 'Cancel', style: 'cancel' }, { text: 'Spend', onPress: () => { successH(); useStore.getState().set({ sparksSpent: s.sparksSpent + k.cost, unlocks: [...s.unlocks, k.key] }); } }]);
  };
  const rows = [badges.slice(0, 3), badges.slice(3, 6), badges.slice(6)];
  return (
    <Screen scroll gap={20}>
      <NavBar title="Rewards" right={<IconBtn icon="flame" onPress={() => router.push('/streak')} />} />
      <Panel gap={14}>
        <Row gap={12}>
          <Glyph icon="trophy" size={80} />
          <Col gap={4} style={{ flex: 1 }}>
            <T v="Overline" c="text/tertiary">Sparks</T>
            <Row gap={8}><Icon name="sparkle" size={22} c="tile/orange/core" /><T v="Numeric/L">{sparks.toLocaleString()}</T></Row>
          </Col>
        </Row>
        <Divider />
        {next ? (
          <>
            <Row between><T v="Label/M">Next badge · {next.label}</T><T v="Label/S" c="text/tertiary">{nextN - streak} days to go</T></Row>
            <Ticks n={30} done={Math.round(next.progress * 30)} h={16} />
          </>
        ) : <T v="Label/M">Every streak badge earned. Legendary.</T>}
      </Panel>
      <Col gap={10}>
        <SecHead title="Badges · tap to open" action={`${badges.filter(b => b.earned).length} of ${badges.length}`} />
        {rows.map((r, i) => (
          <Row key={i} gap={10}>
            {r.map(b => {
              const isNew = b.earned && b.key.startsWith('streak') && !s.claimed.includes(b.key);
              return (
                <Press key={b.key} onPress={() => router.push({ pathname: '/reward/[key]', params: { key: b.key } })} style={[{ flex: 1, paddingVertical: 14, paddingHorizontal: 8, gap: 8, borderRadius: 20, alignItems: 'center', backgroundColor: c['card/fill'], borderWidth: isNew ? 1.5 : 1, borderColor: isNew ? c['tile/orange/core'] : c['card/stroke'] }, dark ? null : shadow(false, 0.04, 4, 16)]}>
                  <View style={{ opacity: b.earned ? 1 : 0.35 }}><Badge k={b.earned ? b.key : 'streak120'} size={72} id={'r' + b.key} /></View>
                  <Col gap={2} center>
                    <T v="Label/S" c={b.earned ? 'text/primary' : 'text/tertiary'} align="center">{b.label}</T>
                    <T v="Body/S" c={isNew ? 'accent/text' : 'text/tertiary'} align="center" numberOfLines={1}>{isNew ? 'New' : b.earned ? 'Earned' : `${Math.round(b.progress * 100)}%`}</T>
                  </Col>
                </Press>
              );
            })}
            {r.length < 3 ? Array.from({ length: 3 - r.length }, (_, k) => <View key={k} style={{ flex: 1 }} />) : null}
          </Row>
        ))}
      </Col>
      <View>
        <SecHead title="Spend sparks" />
        {SHOP.map(k => (
          <ListRow key={k.key} icon={k.icon} title={k.title} sub={k.sub} right={s.unlocks.includes(k.key) ? 'Owned' : String(k.cost)} onPress={() => buy(k)} />
        ))}
        <T v="Body/S" c="text/tertiary" style={{ paddingTop: 8 }}>Sparks: 1 per 5 focused minutes, 5 per finished block, 50 per badge.</T>
      </View>
      {streak === 0 ? <Button label="Start a streak today" variant="Secondary" full onPress={() => router.push('/')} /> : null}
    </Screen>
  );
}
