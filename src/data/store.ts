import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import * as Speech from 'expo-speech';

import { addDays, dayKey, nowMinutes, uid } from './time';
import type { ActiveFocus, Habit, Item, Project, Reminder, Session, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  name: '',
  goalHours: 4,
  wake: 7 * 60,
  windDown: 22 * 60 + 30,
  workDays: [1, 2, 3, 4, 5],
  importCalendar: false,
  appearance: 'system',
  haptics: true,
  reduceMotion: false,
  defaultBlock: 50,
  breakLength: 10,
  silenceInBlocks: true,
  autoStartNext: false,
  sound: 'brown',
  volume: 0.62,
  notify: { blockStarts: true, beforeBlock: true, streakRisk: true, dailyReport: true, weeklyReport: false, startNudge: true, blockEnding: true },
  notifyStyle: 'banner',
  voice: { on: false, style: 'calm' },
  integrations: { appleCalendar: false, focusSync: false },
  sparksSpent: 0,
  claimed: [],
  unlocks: [],
  since: new Date().toISOString(),
};

interface State {
  items: Item[];
  sessions: Session[];
  habits: Habit[];
  projects: Project[];
  reminders: Reminder[];
  settings: Settings;
  focus: ActiveFocus | null;
  lastAdded?: string;

  set: (p: Partial<Settings>) => void;
  addItem: (p: Partial<Item> & { title: string }) => Item;
  updateItem: (id: string, p: Partial<Item>) => void;
  removeItem: (id: string) => void;
  toggleItem: (id: string) => void;
  toggleSubtask: (id: string, sid: string) => void;
  addSubtask: (id: string, title: string) => void;

  startFocus: (o: { itemId?: string; title?: string; minutes?: number }) => void;
  pauseFocus: () => void;
  resumeFocus: () => void;
  extendFocus: (min: number) => void;
  endFocus: (o?: { markDone?: boolean }) => Session | null;
  logBreak: (minutes: number) => void;

  addHabit: (p: Partial<Habit> & { title: string }) => void;
  updateHabit: (id: string, p: Partial<Habit>) => void;
  removeHabit: (id: string) => void;
  toggleHabit: (id: string, day?: string) => void;

  addProject: (p: Partial<Project> & { name: string }) => Project;
  updateProject: (id: string, p: Partial<Project>) => void;
  removeProject: (id: string) => void;

  upsertReminder: (r: Reminder) => void;
  removeReminder: (id: string) => void;

  resetAll: () => void;
  importAll: (data: Partial<Pick<State, 'items' | 'sessions' | 'habits' | 'projects' | 'reminders' | 'settings'>>) => void;
}

const nowIso = () => new Date().toISOString();

export const elapsedMs = (f: ActiveFocus, at = Date.now()) => f.elapsedBefore + (f.pausedAt ? f.pausedAt - f.startedAt : at - f.startedAt);

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      items: [],
      sessions: [],
      habits: [],
      projects: [],
      reminders: [],
      settings: DEFAULT_SETTINGS,
      focus: null,

      set: p => set(s => ({ settings: { ...s.settings, ...p } })),

      addItem: p => {
        const it: Item = { id: uid(), kind: 'task', duration: 15, done: false, subtasks: [], createdAt: nowIso(), ...p };
        set(s => ({ items: [...s.items, it], lastAdded: it.id }));
        return it;
      },
      updateItem: (id, p) => set(s => ({ items: s.items.map(i => (i.id === id ? { ...i, ...p } : i)) })),
      removeItem: id => set(s => ({ items: s.items.filter(i => i.id !== id) })),
      toggleItem: id =>
        set(s => ({ items: s.items.map(i => (i.id === id ? { ...i, done: !i.done, doneAt: !i.done ? nowIso() : undefined } : i)) })),
      toggleSubtask: (id, sid) =>
        set(s => ({ items: s.items.map(i => (i.id === id ? { ...i, subtasks: i.subtasks.map(t => (t.id === sid ? { ...t, done: !t.done } : t)) } : i)) })),
      addSubtask: (id, title) =>
        set(s => ({ items: s.items.map(i => (i.id === id ? { ...i, subtasks: [...i.subtasks, { id: uid(), title, done: false }] } : i)) })),

      startFocus: ({ itemId, title, minutes }) => {
        const it = itemId ? get().items.find(i => i.id === itemId) : undefined;
        const now = Date.now();
        const v = get().settings.voice;
        if (v.on) Speech.speak(`Time to start ${it?.title || title || 'your next block'}`, { rate: v.style === 'brisk' ? 1.1 : v.style === 'whisper' ? 0.85 : 0.95, pitch: v.style === 'whisper' ? 0.9 : 1, volume: v.style === 'whisper' ? 0.5 : 1 });
        set({
          focus: {
            itemId,
            title: it?.title || title || 'Deep work',
            projectId: it?.projectId,
            planned: minutes || it?.duration || get().settings.defaultBlock,
            startedAt: now,
            firstStart: now,
            elapsedBefore: 0,
          },
        });
      },
      pauseFocus: () => set(s => (s.focus && !s.focus.pausedAt ? { focus: { ...s.focus, pausedAt: Date.now() } } : {})),
      resumeFocus: () =>
        set(s => {
          const f = s.focus;
          if (!f || !f.pausedAt) return {};
          return { focus: { ...f, elapsedBefore: f.elapsedBefore + (f.pausedAt - f.startedAt), startedAt: Date.now(), pausedAt: undefined } };
        }),
      extendFocus: min => set(s => (s.focus ? { focus: { ...s.focus, planned: s.focus.planned + min } } : {})),
      endFocus: o => {
        const f = get().focus;
        if (!f) return null;
        const ms = elapsedMs(f);
        const minutes = Math.round(ms / 60000);
        let session: Session | null = null;
        if (minutes >= 1) {
          session = {
            id: uid(), itemId: f.itemId, projectId: f.projectId, title: f.title, kind: 'focus',
            start: new Date(f.firstStart).toISOString(), end: nowIso(), minutes, sound: get().settings.sound,
          };
        }
        set(s => ({
          focus: null,
          sessions: session ? [...s.sessions, session] : s.sessions,
          items: o?.markDone && f.itemId ? s.items.map(i => (i.id === f.itemId ? { ...i, done: true, doneAt: nowIso() } : i)) : s.items,
        }));
        return session;
      },
      logBreak: minutes => {
        if (minutes < 1) return;
        const end = new Date();
        const start = new Date(end.getTime() - minutes * 60000);
        set(s => ({ sessions: [...s.sessions, { id: uid(), title: 'Break', kind: 'break', start: start.toISOString(), end: end.toISOString(), minutes }] }));
      },

      addHabit: p => set(s => ({ habits: [...s.habits, { id: uid(), icon: 'sprout', perWeek: 7, checks: [], createdAt: nowIso(), ...p }] })),
      updateHabit: (id, p) => set(s => ({ habits: s.habits.map(h => (h.id === id ? { ...h, ...p } : h)) })),
      removeHabit: id => set(s => ({ habits: s.habits.filter(h => h.id !== id) })),
      toggleHabit: (id, day = dayKey()) =>
        set(s => ({
          habits: s.habits.map(h => (h.id === id ? { ...h, checks: h.checks.includes(day) ? h.checks.filter(d => d !== day) : [...h.checks, day] } : h)),
        })),

      addProject: p => {
        const pr: Project = { id: uid(), color: 'orange', status: 'active', createdAt: nowIso(), ...p };
        set(s => ({ projects: [...s.projects, pr] }));
        return pr;
      },
      updateProject: (id, p) => set(s => ({ projects: s.projects.map(x => (x.id === id ? { ...x, ...p } : x)) })),
      removeProject: id => set(s => ({ projects: s.projects.filter(x => x.id !== id), items: s.items.map(i => (i.projectId === id ? { ...i, projectId: undefined } : i)) })),

      upsertReminder: r => set(s => ({ reminders: s.reminders.some(x => x.id === r.id) ? s.reminders.map(x => (x.id === r.id ? r : x)) : [...s.reminders, r] })),
      removeReminder: id => set(s => ({ reminders: s.reminders.filter(r => r.id !== id) })),

      resetAll: () => set({ items: [], sessions: [], habits: [], projects: [], reminders: [], focus: null, settings: { ...DEFAULT_SETTINGS, since: nowIso() } }),
      importAll: data => set(s => ({ ...s, ...data, settings: { ...DEFAULT_SETTINGS, ...(data.settings || s.settings) } })),
    }),
    {
      name: 'cold-start',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: s => ({ items: s.items, sessions: s.sessions, habits: s.habits, projects: s.projects, reminders: s.reminders, settings: s.settings, focus: s.focus }),
      merge: (persisted, current) => {
        const p = (persisted || {}) as Partial<State>;
        const projects = (p.projects || []).map(x => ({ ...x, color: x.color ?? (x as unknown as { bot?: { color: Project['color'] } }).bot?.color ?? 'orange' }));
        return { ...current, ...p, projects, settings: { ...DEFAULT_SETTINGS, ...(p.settings || {}), notify: { ...DEFAULT_SETTINGS.notify, ...(p.settings?.notify || {}) } } };
      },
    },
  ),
);

/** Build the first deck from the onboarding answers: focus blocks to meet the goal, between wake-up and wind-down. */
export function buildStarterDeck() {
  const { settings, addItem, addHabit, habits } = useStore.getState();
  const today = dayKey();
  const blockMin = settings.defaultBlock;
  const count = Math.max(1, Math.round((settings.goalHours * 60) / blockMin));
  let t = Math.max(settings.wake + 120, Math.ceil(nowMinutes() / 30) * 30);
  if (t + count * (blockMin + 10) > settings.windDown) t = Math.max(nowMinutes(), settings.wake);
  for (let i = 0; i < count; i++) {
    addItem({ title: `Deep work · block ${i + 1}`, kind: 'focus', date: today, start: t, duration: blockMin });
    t += blockMin + settings.breakLength;
  }
  if (!habits.length) {
    addHabit({ title: 'Meditate · 10 min', icon: 'sprout' });
    addHabit({ title: 'Read 20 pages', icon: 'book-open' });
    addHabit({ title: 'Drink water', icon: 'droplets' });
  }
  return addDays(today, 0);
}
