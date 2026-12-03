import { useEffect, useMemo, useState } from 'react';

import { activeDays, badgesOf, deckOf, sparksOf, statsOf, streakOf } from './derive';
import { useStore } from './store';
import { dayKey, nowMinutes } from './time';

/** Re-render every `ms` (for clocks and the live card). */
export function useNow(ms = 30000) {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setT(Date.now()), ms); return () => clearInterval(id); }, [ms]);
  return t;
}

export function useToday() {
  const t = useNow();
  return { today: dayKey(new Date(t)), now: nowMinutes(new Date(t)), t };
}

export function useDeck(day?: string) {
  const items = useStore(s => s.items);
  const { today } = useToday();
  return useMemo(() => deckOf(items, day || today), [items, day, today]);
}

export function useProgress() {
  const sessions = useStore(s => s.sessions);
  const items = useStore(s => s.items);
  const habits = useStore(s => s.habits);
  const spent = useStore(s => s.settings.sparksSpent);
  const { today } = useToday();
  return useMemo(() => {
    const days = activeDays(sessions, items, habits);
    const streak = streakOf(days, today);
    const stats = statsOf(sessions, days);
    const badges = badgesOf(stats);
    const earned = badges.filter(b => b.earned).length;
    const sparks = sparksOf(sessions, items, earned, spent);
    const totalMin = sessions.filter(s => s.kind === 'focus').reduce((a, s) => a + s.minutes, 0);
    return { days, streak, stats, badges, earned, sparks, totalMin };
  }, [sessions, items, habits, spent, today]);
}
