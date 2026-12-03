import { useStore } from '@/data/store';
import { saveReminder } from '@/services/notify';
import { addDays, dayKey, nowMinutes, uid } from '@/data/time';
import type { Habit, Item, Project, Session } from '@/data/types';

/** A realistic month: the three projects from the design, today's deck around now, 30 days of focus, habits and reminders. */
export function loadSample() {
  const today = dayKey();
  const iso = (day: string, min: number) => { const d = new Date(`${day}T00:00:00`); d.setMinutes(min); return d.toISOString(); };
  const projects: Project[] = [
    { id: uid(), name: 'Thesis', bot: { shape: 'sprout', color: 'green', trait: 'leaf' }, status: 'active', due: addDays(today, 43), createdAt: iso(addDays(today, -40), 600) },
    { id: uid(), name: 'Arealab website', bot: { shape: 'dash', color: 'blue', trait: 'feet' }, status: 'active', due: addDays(today, 5), createdAt: iso(addDays(today, -30), 600) },
    { id: uid(), name: 'Portfolio refresh', bot: { shape: 'bloom', color: 'pink', trait: 'petal' }, status: 'active', createdAt: iso(addDays(today, -20), 600) },
  ];
  const [thesis, arealab, portfolio] = projects.map(p => p.id);
  const n = Math.max(8 * 60, Math.floor(nowMinutes() / 10) * 10 - 20);
  const mk = (p: Partial<Item> & { title: string }): Item => ({ id: uid(), kind: 'task', duration: 15, done: false, subtasks: [], createdAt: new Date().toISOString(), ...p });
  const items: Item[] = [
    mk({ title: 'Meditate', kind: 'habit', date: today, start: n - 180, duration: 15, done: true, doneAt: iso(today, n - 165) }),
    mk({ title: 'Onboarding flow', kind: 'focus', projectId: portfolio, date: today, start: n - 130, duration: 50, done: true, doneAt: iso(today, n - 80) }),
    mk({ title: 'Reply to Slack threads', kind: 'task', date: today, start: n - 70, duration: 20, done: true, doneAt: iso(today, n - 50) }),
    mk({ title: 'Write thesis chapter 3', kind: 'focus', projectId: thesis, date: today, start: n - 10, duration: 50, priority: 'high', subtasks: [{ id: uid(), title: 'Outline section 3.2', done: true }, { id: uid(), title: 'Pull quotes from interviews', done: true }, { id: uid(), title: 'Draft 800 words', done: false }, { id: uid(), title: 'Fix citations', done: false }] }),
    mk({ title: 'Reply to Priya', kind: 'task', date: today, start: n + 50, duration: 15 }),
    mk({ title: 'Team sync', kind: 'meeting', date: today, start: n + 80, duration: 30 }),
    mk({ title: 'Pricing page copy', kind: 'focus', projectId: arealab, date: today, start: n + 200, duration: 90 }),
    mk({ title: 'Gym', kind: 'habit', date: today, start: Math.max(n + 320, 18 * 60), duration: 60 }),
    mk({ title: 'Book dentist', date: today, start: undefined }),
    mk({ title: 'Send invoice to Arealab', projectId: arealab, date: today }),
    mk({ title: 'Buy a new notebook', date: addDays(today, 2) }),
    mk({ title: 'Renew passport', date: addDays(today, 4) }),
    mk({ title: 'Pick three case studies', projectId: portfolio }),
    mk({ title: 'Water the plants' }),
  ];
  const sessions: Session[] = [];
  let seed = 3; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let d = 34; d >= 1; d--) {
    const day = addDays(today, -d);
    if (R() < 0.08 && d > 3) continue;
    let t = 8 * 60 + 40 + Math.round(R() * 60);
    const blocks = 2 + Math.floor(R() * 3);
    for (let b = 0; b < blocks; b++) {
      const m = [25, 45, 50, 50, 60, 90][Math.floor(R() * 6)];
      const pid = [thesis, thesis, arealab, portfolio][Math.floor(R() * 4)];
      sessions.push({ id: uid(), projectId: pid, title: pid === thesis ? 'Thesis writing' : pid === arealab ? 'Arealab build' : 'Portfolio', kind: 'focus', start: iso(day, t), end: iso(day, t + m), minutes: m, sound: 'brown' });
      t += m + 10 + Math.round(R() * 60);
    }
  }
  sessions.push({ id: uid(), itemId: items[1].id, projectId: portfolio, title: 'Onboarding flow', kind: 'focus', start: iso(today, n - 130), end: iso(today, n - 80), minutes: 50, sound: 'rain' });
  const checks = (p: number) => Array.from({ length: 30 }, (_, i) => addDays(today, -i - 1)).filter(() => R() < p);
  const habits: Habit[] = [
    { id: uid(), title: 'Meditate · 10 min', icon: 'sprout', perWeek: 7, checks: [today, ...checks(0.9)], createdAt: iso(addDays(today, -40), 0) },
    { id: uid(), title: 'Read 20 pages', icon: 'book-open', perWeek: 7, checks: checks(0.75), createdAt: iso(addDays(today, -40), 0) },
    { id: uid(), title: 'Gym', icon: 'dumbbell', perWeek: 3, checks: checks(0.45), createdAt: iso(addDays(today, -40), 0) },
    { id: uid(), title: 'Drink water', icon: 'droplets', perWeek: 7, checks: [today, ...checks(0.8)], createdAt: iso(addDays(today, -40), 0) },
    { id: uid(), title: 'Journal', icon: 'notebook-pen', perWeek: 7, checks: checks(0.7), createdAt: iso(addDays(today, -40), 0) },
    { id: uid(), title: 'Asleep by 11', icon: 'moon-star', perWeek: 7, checks: checks(0.6), createdAt: iso(addDays(today, -40), 0) },
  ];
  const st = useStore.getState();
  useStore.setState({
    projects: [...st.projects, ...projects],
    items: [...st.items.filter(i => !(i.date === today && i.title.startsWith('Deep work · block'))), ...items],
    sessions: [...st.sessions, ...sessions],
    habits: [...st.habits.filter(h => !['Meditate · 10 min', 'Read 20 pages', 'Drink water'].includes(h.title)), ...habits],
    settings: { ...st.settings, since: iso(addDays(today, -35), 0) },
  });
  if (!st.reminders.length) {
    saveReminder({ title: 'Call mom', icon: 'phone', repeat: 'weekly', weekday: 0, time: 18 * 60 }).catch(() => {});
    saveReminder({ title: 'Drink water', icon: 'droplets', repeat: 'interval', everyHours: 2, time: 9 * 60, until: 19 * 60 }).catch(() => {});
    saveReminder({ title: 'Wind down', icon: 'moon', repeat: 'daily', time: 22 * 60 + 30, enabled: false }).catch(() => {});
  }
}
