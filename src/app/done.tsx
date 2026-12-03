import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';

import { Confetti } from '@/components/Confetti';
import { Ring } from '@/components/Ring';
import { focusMin, liveOf } from '@/data/derive';
import { useDeck, useNow, useProgress, useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { durShort, hm } from '@/data/time';
import { useTheme } from '@/theme';
import { Button, Col, Dots, Icon, IconBtn, Panel, Row, Screen, Spacer, Stat, T } from '@/ui';

/** Counts 0 → n in five quick steps (0.8 s, ease out). */
function CountUp({ to }: { to: number }) {
  const reduce = useStore(s => s.settings.reduceMotion);
  const [v, setV] = useState(reduce ? to : 0);
  useEffect(() => {
    if (reduce) return;
    const steps = [0.24, 0.52, 0.82, 1];
    const ts = steps.map((f, i) => setTimeout(() => setV(Math.round(to * f)), 400 + i * 160));
    return () => ts.forEach(clearTimeout);
  }, [to, reduce]);
  return (
    <Row gap={8} align="flex-end">
      <Dots value={String(v)} h={56} />
      <T v="Title/M" c="text/secondary" style={{ marginBottom: 6 }}>min</T>
    </Row>
  );
}

export default function Done() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const sessions = useStore(s => s.sessions);
  const claimed = useStore(s => s.settings.claimed);
  const { today, now } = useToday();
  const { streak, badges } = useProgress();
  const deck = useDeck();
  const s = sessions.find(x => x.id === id) || sessions[sessions.length - 1];
  const next = useMemo(() => liveOf(deck, now), [deck, now]);
  const unclaimed = badges.find(b => b.earned && b.key.startsWith('streak') && !claimed.includes(b.key));
  const { c } = useTheme();
  void c;

  const startNext = () => {
    if (!next) return;
    useStore.getState().startFocus({ itemId: next.item.id });
    router.replace('/focus');
  };
  const auto = useStore(st => st.settings.autoStartNext);
  const [t0] = useState(() => Date.now());
  const t = useNow(250);
  const count = auto && next ? Math.max(0, 5 - Math.floor((t - t0) / 1000)) : null;
  useEffect(() => { if (count === 0) startNext(); }, [count]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Screen center gap={18} bottom={unclaimed ? <Button label="You unlocked a streak badge" full onPress={() => router.replace('/streak')} /> : <Button label="Back to my deck" variant="Secondary" full onPress={() => router.replace('/')} />}>
      <Spacer />
      <Ring size={248} progress={1} animate delay={300}>
        <Icon name="check" size={88} sw={1.25} />
      </Ring>
      <Col gap={2} center>
        <CountUp to={s?.minutes ?? 0} />
        <T v="Body/M" c="text/secondary" align="center">{s ? `${s.title} · logged` : 'Session logged'}</T>
      </Col>
      <Row gap={10} style={{ alignSelf: 'stretch' }}>
        <Stat value={durShort(focusMin(sessions, today))} label="Focus today" />
        <Stat value={String(streak)} label="Day streak" tile="orange" />
      </Row>
      {next ? (
        <View style={{ alignSelf: 'stretch' }}>
          <Panel>
            <Row gap={12}>
              <Col gap={2} style={{ flex: 1 }}>
                <T v="Overline" c="text/tertiary">{count != null && count > 0 ? `Starting in ${count}` : `Up next · ${hm(next.item.start!)}`}</T>
                <T v="Title/M" numberOfLines={1}>{next.item.title}</T>
              </Col>
              <IconBtn icon="play" st="accent" onPress={startNext} />
            </Row>
          </Panel>
        </View>
      ) : null}
      <Spacer />
      <Confetti top={160} />
    </Screen>
  );
}
