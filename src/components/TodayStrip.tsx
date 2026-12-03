import { View } from 'react-native';

import { end } from '@/data/derive';
import type { Item } from '@/data/types';
import { useTheme } from '@/theme';

/** Today's blocks as a thin timeline: past greyed, now warm, upcoming outlined. */
export function TodayStrip({ deck, now }: { deck: Item[]; now: number }) {
  const { c } = useTheme();
  if (!deck.length) return null;
  const from = Math.min(8 * 60, deck[0].start!), to = Math.max(22 * 60, end(deck[deck.length - 1]));
  return (
    <View style={{ height: 8, flexDirection: 'row' }}>
      {deck.map(b => {
        const isNow = b.start! <= now && end(b) > now && !b.done;
        const past = b.done || end(b) <= now;
        return (
          <View key={b.id} style={{ position: 'absolute', left: `${((b.start! - from) / (to - from)) * 100}%`, width: `${Math.max(1.5, (b.duration / (to - from)) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: isNow ? c['tile/orange/core'] : past ? c['state/done'] : c['line/strong'] }} />
        );
      })}
    </View>
  );
}

