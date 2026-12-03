import { View } from 'react-native';

import { cardLabel, end, KIND, lookOf } from '@/data/derive';
import { dur, hm } from '@/data/time';
import type { Item, Project } from '@/data/types';
import { shadow, useTheme } from '@/theme';
import { Dots, Icon, LiveDot, Row, T, Ticks, TileBg } from '@/ui';

/** The deck card. Live = a vivid tile in the block's colour with a big countdown, a live dot and progress ticks. Next/Done sit plainer. */
export function DeckCard({ item, state, projects, now, elapsed }: { item: Item; state: 'now' | 'next' | 'late' | 'done'; projects: Project[]; now: number; elapsed?: number }) {
  const { c, dark } = useTheme();
  const look = lookOf(item, projects);
  const live = state !== 'done';
  const isNow = state === 'now';
  const total = item.duration;
  const spent = isNow ? Math.max(0, Math.min(total, elapsed ?? now - item.start!)) : 0;
  const left = isNow ? `${Math.max(0, Math.round(total - spent))} min left` : state === 'next' ? `${dur(total)} · starts in ${dur(Math.max(1, item.start! - now))}` : state === 'late' ? `${dur(total)} · was ${hm(item.start!)}` : `${dur(total)} · logged`;
  const right = isNow ? `${Math.round(spent)} of ${total} min` : item.projectId ? projects.find(p => p.id === item.projectId)?.name : KIND[item.kind];
  const ticks = 24;
  return (
    <View style={[{ borderRadius: 32, overflow: 'hidden', paddingTop: 16, paddingHorizontal: 20, paddingBottom: 20, gap: 10, backgroundColor: c['card/fill'] }, live ? shadow(dark, dark ? 0.5 : 0.12, 14, 32) : null]}>
      {live ? <TileBg fam={look.fam} radius={32} /> : null}
      {live ? (
        <Row between style={{ height: 120, alignItems: 'flex-end' }}>
          <Row gap={8} style={{ alignItems: 'flex-end' }}>
            <Dots value={isNow ? String(Math.max(0, Math.round(total - spent))) : hm(item.start!).replace(/\s?[ap]m$/i, '')} h={72} c="text/on-tile" />
            <T v="Label/M" c="text/on-tile-2" style={{ marginBottom: 6 }}>{isNow ? 'min left' : 'starts'}</T>
          </Row>
          <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)', marginBottom: 8 }}>
            <Icon name={look.icon} size={20} c="text/on-tile" />
          </View>
        </Row>
      ) : null}
      <Row between>
        <Row gap={6}>
          {isNow ? <LiveDot /> : null}
          <T v="Overline" c={live ? 'text/on-tile-2' : 'text/tertiary'}>{cardLabel(item, state, now)}</T>
        </Row>
        <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 999, justifyContent: 'center', backgroundColor: live ? 'rgba(255,255,255,0.24)' : 'transparent' }}>
          <T v="Label/S" c={live ? 'text/on-tile' : 'text/secondary'}>{KIND[item.kind]}</T>
        </View>
      </Row>
      <T v={live ? 'Heading/H2' : 'Title/M'} c={live ? 'text/on-tile' : 'text/tertiary'} numberOfLines={2}>{item.title}</T>
      <Row between>
        <T v="Label/S" c={live ? 'text/on-tile-2' : 'text/tertiary'}>{left}</T>
        {right ? <T v="Label/S" c={live ? 'text/on-tile-2' : 'text/tertiary'}>{right}</T> : null}
      </Row>
      {isNow ? <Ticks n={ticks} done={Math.max(1, Math.round((spent / total) * ticks))} tile /> : null}
    </View>
  );
}

export const blockRange = (it: Item) => `${hm(it.start!)}–${hm(end(it))}`;
