import * as Calendar from 'expo-calendar/legacy';
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { ChoiceSheet, TimeSheet } from '@/components/Sheet';
import { bloom, Loader } from '@/components/Motion';
import { Splash } from '@/components/Splash';
import { buildStarterDeck, useStore } from '@/data/store';
import { hm } from '@/data/time';
import { importCalendarToday } from '@/services/calendar';
import { shadow, type TileFam, useTheme } from '@/theme';
import { Glyph, Button, Chip, Col, Divider, ListRow, Pager, Panel, Row, Screen, T, Tile, Toggle } from '@/ui';

const ONB: [string, TileFam, string, string][] = [
  ['layers', 'orange', 'Your day, as a deck of cards', 'Everything you plan becomes a card. The one on top is what you do now.'],
  ['circle-play', 'green', 'Start in one tap', 'A three-second count-in, a quiet timer and the sound you like. No set-up.'],
  ['chart', 'blue', 'Every minute counts itself', 'Focus is logged to your calendar and turned into reports written for you.'],
];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const workDaysLabel = (d: number[]) => {
  const s = [...d].sort().join(',');
  if (s === '1,2,3,4,5') return 'Mon – Fri';
  if (s === '0,1,2,3,4,5,6') return 'Every day';
  if (s === '1,2,3,4,5,6') return 'Mon – Sat';
  return [...d].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(x => DAYS[x]).join(', ') || 'None';
};

function Onboarding({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions();
  const { dark } = useTheme();
  const [page, setPage] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const next = () => (page < 2 ? ref.current?.scrollTo({ x: (page + 1) * width, animated: true }) : onDone());
  return (
    <Screen pad={0} gap={24} bottom={<Button label={page < 2 ? 'Next' : 'Get started'} full onPress={next} />}>
      <Row style={{ justifyContent: 'flex-end', paddingHorizontal: 20 }}>
        <T v="Label/M" c="text/secondary" onPress={onDone} suppressHighlighting>Skip</T>
      </Row>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / width))} style={{ flexGrow: 0 }}>
        {ONB.map(([pose, fam, title, body]) => (
          <View key={pose} style={{ width, paddingHorizontal: 20, gap: 24 }}>
            <Tile fam={fam} radius={40} style={[{ height: 340, alignItems: 'center', justifyContent: 'center' }, shadow(dark, dark ? 0.5 : 0.12, 14, 32)]}>
              <Glyph icon={pose} size={168} tile />
            </Tile>
            <View style={{ alignItems: 'center' }}><Pager n={3} on={ONB.findIndex(o => o[0] === pose)} /></View>
            <Col gap={12}>
              <T v="Heading/H1">{title}</T>
              <T v="Body/L" c="text/secondary">{body}</T>
            </Col>
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

function Goal() {
  const { width, height } = useWindowDimensions();
  const s = useStore(st => st.settings);
  const set = useStore(st => st.set);
  const { c } = useTheme();
  const [sheet, setSheet] = useState<null | 'wake' | 'wind' | 'days'>(null);
  const [building, setBuilding] = useState(false);
  const finish = async () => {
    set({ onboarded: true, since: new Date().toISOString() });
    if (s.importCalendar) await importCalendarToday().catch(() => {});
    buildStarterDeck();
    useStore.setState({ lastAdded: undefined });
    setBuilding(true);
    setTimeout(() => bloom({ at: { x: width / 2, y: height / 2 }, label: 'Ready', sub: 'Your first deck is set', onCovered: () => router.replace('/') }), 1400);
  };
  const toggleCal = async (v: boolean) => {
    if (v) {
      const r = await Calendar.requestCalendarPermissionsAsync().catch(() => ({ granted: false }));
      set({ importCalendar: r.granted, integrations: { ...s.integrations, appleCalendar: r.granted } });
    } else set({ importCalendar: false });
  };
  if (building) return <Screen center><Loader size={64} label="Building your deck" /></Screen>;
  return (
    <Screen scroll gap={24} bottom={<Button label="Build my deck" full onPress={finish} />}>
      <Col gap={10}>
        <T v="Overline" c="accent/text">Step 2 of 2</T>
        <T v="Heading/H1">How much deep work a day?</T>
        <T v="Body/L" c="text/secondary">Cold Start fills your deck around this goal. You can change it later.</T>
      </Col>
      <Row gap={8} wrap>
        {[2, 3, 4, 6].map(h => <Chip key={h} label={`${h} h`} on={s.goalHours === h} onPress={() => set({ goalHours: h })} />)}
      </Row>
      <Panel pad={[4, 16]} gap={0}>
        <ListRow icon="sun" title="Wake up" right={hm(s.wake, { ampm: true })} onPress={() => setSheet('wake')} />
        <Divider />
        <ListRow icon="moon" title="Wind down" right={hm(s.windDown, { ampm: true })} onPress={() => setSheet('wind')} />
        <Divider />
        <ListRow icon="calendar" title="Work days" right={workDaysLabel(s.workDays)} onPress={() => setSheet('days')} />
      </Panel>
      <Panel pad={16}>
        <Row between gap={12}>
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Body/L">Import my calendar</T>
            <T v="Body/S" c="text/tertiary">Meetings land on your deck</T>
          </Col>
          <Toggle on={s.importCalendar} onChange={toggleCal} />
        </Row>
      </Panel>
      <Panel pad={16}>
        <T v="Body/S" c="text/tertiary">What should Cold Start call you?</T>
        <TextInput value={s.name} onChangeText={name => set({ name })} placeholder="Your name" placeholderTextColor={c['text/tertiary']} style={{ fontFamily: 'Geist_400Regular', fontSize: 16, color: c['text/primary'], paddingVertical: 4 }} returnKeyType="done" />
      </Panel>
      <TimeSheet open={sheet === 'wake'} value={s.wake} title="Wake up" onClose={() => setSheet(null)} onSave={wake => set({ wake })} />
      <TimeSheet open={sheet === 'wind'} value={s.windDown} title="Wind down" onClose={() => setSheet(null)} onSave={windDown => set({ windDown })} />
      <ChoiceSheet multi open={sheet === 'days'} title="Work days" value={s.workDays} onClose={() => setSheet(null)}
        options={[1, 2, 3, 4, 5, 6, 0].map(d => ({ label: DAYS[d], value: d }))}
        onPick={d => set({ workDays: s.workDays.includes(d) ? s.workDays.filter(x => x !== d) : [...s.workDays, d] })} />
    </Screen>
  );
}

export default function Welcome() {
  const [step, setStep] = useState<'splash' | 'onb' | 'goal'>('splash');
  const toOnb = useCallback(() => setStep('onb'), []);
  if (step === 'splash') return <Splash onDone={toOnb} />;
  return (
    <Animated.View key={step} entering={FadeIn.duration(400)} style={{ flex: 1 }}>
      {step === 'onb' ? <Onboarding onDone={() => setStep('goal')} /> : <Goal />}
    </Animated.View>
  );
}
