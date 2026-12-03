import type { TileFam } from '@/theme/tokens';

import { addDays, dayKey, dur, fromKey, hm, nowMinutes, weekStart } from './time';
import type { Habit, Item, Kind, Project, Session } from './types';

export const KIND: Record<Kind, string> = { focus: 'Focus', task: 'Task', meeting: 'Meeting', habit: 'Habit', reminder: 'Reminder', break: 'Break' };

const TILE_OF: Record<string, TileFam> = { green: 'green', blue: 'blue', pink: 'pink', orange: 'orange', amber: 'orange', coral: 'pink', slate: 'blue', theme: 'orange' };
export const famOfColor = (c?: string): TileFam => TILE_OF[c || 'theme'] || 'orange';
/** Older saved projects kept their colour under bot.color. */
export const projectColor = (p?: Project) => p?.color ?? (p as unknown as { bot?: { color: Project['color'] } } | undefined)?.bot?.color;
export const projectFam = (p?: Project): TileFam => famOfColor(projectColor(p));

export const KIND_ICON: Record<Kind, string> = { focus: 'timer', task: 'check', meeting: 'calendar', habit: 'repeat', reminder: 'bell', break: 'coffee' };
const KIND_FAM: Record<Kind, TileFam> = { focus: 'orange', task: 'blue', meeting: 'pink', habit: 'green', reminder: 'orange', break: 'blue' };

/** How an item looks: its project's colour, or the tile and icon for its kind. */
export function lookOf(it: Item, projects: Project[]): { fam: TileFam; icon: string } {
  const p = it.projectId ? projects.find(x => x.id === it.projectId) : undefined;
  return { fam: p ? projectFam(p) : KIND_FAM[it.kind], icon: KIND_ICON[it.kind] };
}

export const end = (it: Item) => (it.start ?? 0) + it.duration;
export const deckOf = (items: Item[], day = dayKey()) => items.filter(i => i.date === day && i.start != null).sort((a, b) => a.start! - b.start!);
export const todosOf = (items: Item[]) => items.filter(i => i.kind === 'task');

/** The live card: what is on now, else the next not-done block. */
export function liveOf(deck: Item[], now = nowMinutes()) {
  const cur = deck.find(i => !i.done && i.start! <= now && end(i) > now);
  if (cur) return { item: cur, state: 'now' as const };
  const next = deck.find(i => !i.done && i.start! > now);
  if (next) return { item: next, state: 'next' as const };
  const late = deck.find(i => !i.done);
  if (late) return { item: late, state: 'late' as const };
  return null;
}

export function cardLabel(it: Item, state: 'now' | 'next' | 'late' | 'done', now = nowMinutes()) {
  const range = `${hm(it.start!)}–${hm(end(it))}`;
  if (state === 'now') return `NOW · ${range}`;
  if (state === 'next') return `UP NEXT · ${range}`;
  if (state === 'done') return `DONE · ${range}`;
  return `MISSED · ${range}`;
}

export const sessionsOn = (sessions: Session[], day: string) => sessions.filter(s => s.kind === 'focus' && dayKey(new Date(s.start)) === day);
export const focusMin = (sessions: Session[], day: string) => sessionsOn(sessions, day).reduce((a, s) => a + s.minutes, 0);
export const focusIn = (sessions: Session[], from: string, to: string) =>
  sessions.filter(s => s.kind === 'focus').filter(s => { const k = dayKey(new Date(s.start)); return k >= from && k <= to; });

/** Days with at least one focus session or a finished block count toward the streak. */
export function activeDays(sessions: Session[], items: Item[], habits: Habit[]) {
  const set = new Set<string>();
  for (const s of sessions) if (s.kind === 'focus') set.add(dayKey(new Date(s.start)));
  for (const i of items) if (i.done && i.doneAt) set.add(dayKey(new Date(i.doneAt)));
  for (const h of habits) for (const d of h.checks) set.add(d);
  return set;
}
export function streakOf(days: Set<string>, today = dayKey()) {
  let k = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(k)) { n++; k = addDays(k, -1); }
  return n;
}
export function longestStreak(days: Set<string>) {
  const sorted = [...days].sort();
  let best = 0, run = 0, prev = '';
  for (const d of sorted) { run = prev && addDays(prev, 1) === d ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return best;
}

export const BADGE_LIST: { key: string; label: string; need: string; test: (x: Stats) => number }[] = [
  { key: 'streak7', label: '7 days', need: '7-day streak', test: x => x.best / 7 },
  { key: 'streak30', label: '30 days', need: '30-day streak', test: x => x.best / 30 },
  { key: 'streak100', label: '100 days', need: '100-day streak', test: x => x.best / 100 },
  { key: 'early', label: 'Early bird', need: '10 starts before 9 AM', test: x => x.early / 10 },
  { key: 'deep', label: 'Deep diver', need: 'A 2 h session', test: x => x.longest / 120 },
  { key: 'focus50', label: 'Flow state', need: 'A full 50-min block', test: x => x.longest / 50 },
  { key: 'streak120', label: '120 days', need: '120-day streak', test: x => x.best / 120 },
];
export type Stats = { best: number; early: number; longest: number };

export function statsOf(sessions: Session[], days: Set<string>): Stats {
  const f = sessions.filter(s => s.kind === 'focus');
  return {
    best: longestStreak(days),
    early: f.filter(s => new Date(s.start).getHours() < 9).length,
    longest: f.reduce((a, s) => Math.max(a, s.minutes), 0),
  };
}
export function badgesOf(st: Stats) {
  return BADGE_LIST.map(b => ({ ...b, progress: Math.min(1, b.test(st)), earned: b.test(st) >= 1 }));
}

/** Sparks: 1 per 5 focused minutes, 5 per finished block, 50 per badge, minus what was spent. */
export function sparksOf(sessions: Session[], items: Item[], earned: number, spent: number) {
  const fm = sessions.filter(s => s.kind === 'focus').reduce((a, s) => a + s.minutes, 0);
  return Math.floor(fm / 5) + items.filter(i => i.done).length * 5 + earned * 50 - spent;
}

/** Focus minutes per hour of the day, 0..23 */
export function byHour(sessions: Session[], day: string) {
  const out = Array(24).fill(0);
  for (const s of sessionsOn(sessions, day)) {
    let t = new Date(s.start).getTime();
    const e = new Date(s.end).getTime();
    while (t < e) {
      const d = new Date(t);
      const next = new Date(d); next.setMinutes(60, 0, 0);
      const slice = Math.min(next.getTime(), e) - t;
      out[d.getHours()] += slice / 60000;
      t = next.getTime();
    }
  }
  return out;
}

export function weekDays(day = dayKey()) {
  const ws = weekStart(day);
  return Array.from({ length: 7 }, (_, i) => addDays(ws, i));
}

export function projectHours(sessions: Session[], projects: Project[], from: string, to: string) {
  const f = focusIn(sessions, from, to);
  return projects
    .map(p => ({ p, min: f.filter(s => s.projectId === p.id).reduce((a, s) => a + s.minutes, 0) }))
    .filter(x => x.min > 0)
    .sort((a, b) => b.min - a.min);
}

export const heatLevel = (min: number, goalMin: number) => (min <= 0 ? 0 : min < goalMin * 0.25 ? 1 : min < goalMin * 0.6 ? 2 : min < goalMin ? 3 : 4);

/** A short, plain story about the day, written from the numbers. */
export function dayStory(sessions: Session[], day: string, goalMin: number) {
  const ss = sessionsOn(sessions, day).sort((a, b) => a.start.localeCompare(b.start));
  const total = ss.reduce((a, s) => a + s.minutes, 0);
  if (!ss.length) return { headline: 'A quiet day so far.', story: 'Nothing logged yet. Start one block and Cold Start writes the rest for you.' };
  const first = new Date(ss[0].start);
  const best = ss.reduce((a, s) => (s.minutes > a.minutes ? s : a), ss[0]);
  const pct = total / goalMin;
  const warmth = pct >= 1 ? 'A warm day.' : pct >= 0.6 ? 'A steady day.' : 'A slow start.';
  const headline = `${warmth} You started at ${hm(first.getHours() * 60 + first.getMinutes())}.`;
  const story = `Your longest block was ${dur(best.minutes)} on “${best.title}”. ${pct >= 1 ? 'Goal met. Same start tomorrow?' : `${dur(Math.max(0, goalMin - total))} short of your goal. Tomorrow adds one block early.`}`;
  return { headline, story, total, first };
}

export function monthDays(year: number, month: number) {
  const n = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: n }, (_, i) => dayKey(new Date(year, month, i + 1)));
}
export const mondayOffset = (k: string) => (fromKey(k).getDay() + 6) % 7;
