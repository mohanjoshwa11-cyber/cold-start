import { router } from 'expo-router';
import { Share, View } from 'react-native';

import { Confetti } from '@/components/Confetti';
import { Orbit } from '@/components/Orbit';
import { useProgress, useToday } from '@/data/hooks';
import { drain } from '@/components/Liquid';
import { useStore } from '@/data/store';
import { weekDays } from '@/data/derive';
import { shadow, useTheme } from '@/theme';
import { Button, Col, Icon, Row, Screen, Spacer, T, WarmFill, successH } from '@/ui';

const NEXT = [7, 30, 100, 120, 200, 365];

export default function Streak() {
  const { c } = useTheme();
  const { streak, badges, days, stats } = useProgress();
  const { today } = useToday();
  const claimed = useStore(s => s.settings.claimed);
  const unclaimed = badges.find(b => b.earned && b.key.startsWith('streak') && !claimed.includes(b.key));
  const next = NEXT.find(n => n > streak) || streak + 100;
  const prev = [...NEXT].reverse().find(n => n <= streak) || 0;
  const week = weekDays(today);
  const claim = () => {
    if (unclaimed) { successH(); useStore.getState().set({ claimed: [...claimed, unclaimed.key] }); drain({ label: 'Unlocked', sub: `${unclaimed.label} badge`, onCovered: () => router.replace({ pathname: '/reward/[key]', params: { key: unclaimed.key } }) }); }
    else router.back();
  };
  return (
    <Screen center gap={24} bottom={
      <Col gap={10}>
        <Button label={unclaimed ? 'Claim reward' : 'Keep going'} full onPress={claim} />
        <Button label="Share" variant="Ghost" full onPress={() => Share.share({ message: `${streak} days in a row on Cold Start.` })} />
      </Col>
    }>
      <Spacer />
      <Orbit progress={(streak - prev) / (next - prev) || 0} count={streak} />
      <Col gap={8} center>
        <T v="Heading/H1" align="center">{streak} day{streak === 1 ? '' : 's'} in a row</T>
        <T v="Body/L" c="text/secondary" align="center" style={{ maxWidth: 300 }}>
          {unclaimed ? `${streak >= stats.best ? 'Your longest streak yet. ' : ''}You earned 50 sparks and the ${unclaimed.label} badge.` : `${next - streak} more day${next - streak === 1 ? '' : 's'} to the ${next}-day badge.`}
        </T>
      </Col>
      <Row between style={{ alignSelf: 'stretch' }}>
        {week.map((d, i) => {
          const isToday = d === today, done = days.has(d);
          return (
            <Col key={d} gap={8} center>
              <View style={[{ width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: done && !isToday ? c['accent/soft'] : 'transparent', borderWidth: !done && d > today ? 1 : 0, borderColor: c['line/subtle'] }, isToday && done ? shadow(true, 0.5, 4, 12) : null]}>
                {isToday && done ? <WarmFill /> : null}
                {done ? <Icon name="check" size={16} c={isToday ? 'cta/on' : 'accent/text'} /> : null}
              </View>
              <T v="Label/S" c={isToday ? 'text/primary' : 'text/tertiary'}>{'MTWTFSS'[i]}</T>
            </Col>
          );
        })}
      </Row>
      <Spacer />
      {unclaimed ? <Confetti top={260} /> : null}
    </Screen>
  );
}
