import * as Notifications from 'expo-notifications';

import { deckOf, end, focusMin } from '@/data/derive';
import { useStore } from '@/data/store';
import { dayKey, hm, uid } from '@/data/time';
import type { Reminder } from '@/data/types';

const T = Notifications.SchedulableTriggerInputTypes;
let ready = false;

export function setupNotifications() {
  if (ready) return;
  ready = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => {
      // never interrupt a running block, unless it is the block-ending nudge
      const inFocus = !!useStore.getState().focus;
      return { shouldShowBanner: !inFocus, shouldShowList: true, shouldPlaySound: !inFocus, shouldSetBadge: false };
    },
  });
  // keep the deck's nudges in step with the data
  let last = '';
  useStore.subscribe(s => {
    const sig = JSON.stringify([dayKey(), deckOf(s.items).map(i => [i.id, i.start, i.done, i.title]), s.settings.notify, s.settings.windDown, focusMin(s.sessions, dayKey()) > 0]);
    if (sig !== last) { last = sig; scheduleDay().catch(() => {}); }
  });
}

export async function ensurePermission() {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync();
  return r.granted;
}

const DAY_TAG = 'cs-day';

/** Today's nudges: block starts, 5 min before, streak at risk, daily report. Three a day at most outside blocks. */
export async function scheduleDay() {
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter(n => (n.content.data as { tag?: string })?.tag === DAY_TAG).map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  const { items, settings, sessions } = useStore.getState();
  const now = Date.now();
  const today = dayKey();
  const at = (min: number) => { const d = new Date(); d.setHours(0, 0, 0, 0); return new Date(d.getTime() + min * 60000); };
  const plan: { when: Date; title: string; body: string }[] = [];
  for (const it of deckOf(items, today).filter(i => !i.done)) {
    if (settings.notify.beforeBlock) plan.push({ when: at(it.start! - 5), title: `${it.title} in 5 min`, body: `Next on your deck · ${hm(it.start!)}` });
    if (settings.notify.blockStarts) plan.push({ when: at(it.start!), title: `Time to start ${it.title}`, body: `${it.duration} min · tap to focus` });
    if (settings.notify.startNudge && it.kind === 'focus') plan.push({ when: at(it.start! + 2), title: 'Still cold?', body: `${it.title} started 2 min ago. One tap warms it up.` });
    if (settings.notify.blockEnding && it.kind === 'focus') plan.push({ when: at(end(it) - 5), title: '5 minutes left', body: it.title });
  }
  if (settings.notify.streakRisk && focusMin(sessions, today) === 0) plan.push({ when: at(21 * 60), title: 'Streak at risk', body: 'Nothing logged today yet. One 10-minute block keeps it alive.' });
  if (settings.notify.weeklyReport && new Date().getDay() === 0) plan.push({ when: at(18 * 60), title: 'Your weekly report is ready', body: 'How the week went, written for you' });
  if (settings.notify.dailyReport) plan.push({ when: at(21 * 60), title: 'Your daily report is ready', body: 'Written for you · tap to read' });
  for (const p of plan.filter(p => p.when.getTime() > now + 5000)) {
    await Notifications.scheduleNotificationAsync({
      content: { title: p.title, body: p.body, data: { tag: DAY_TAG } },
      trigger: { type: T.DATE, date: p.when },
    });
  }
}

/** Schedule (or cancel) the notifications for one reminder. Returns the scheduled ids. */
export async function scheduleReminder(r: Reminder): Promise<string[]> {
  await Promise.all(r.notificationIds.map(id => Notifications.cancelScheduledNotificationAsync(id).catch(() => {})));
  if (!r.enabled) return [];
  if (!(await ensurePermission())) return [];
  const content = { title: r.title, body: 'Cold Start reminder', data: { reminder: r.id } };
  const hour = Math.floor(r.time / 60), minute = r.time % 60;
  const ids: string[] = [];
  if (r.repeat === 'daily') ids.push(await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.DAILY, hour, minute } }));
  else if (r.repeat === 'weekly') ids.push(await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.WEEKLY, weekday: (r.weekday ?? 0) + 1, hour, minute } }));
  else if (r.repeat === 'interval') {
    const every = r.everyHours || 2, until = r.until ?? 19 * 60;
    for (let t = r.time; t <= until; t += every * 60) ids.push(await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.DAILY, hour: Math.floor(t / 60), minute: t % 60 } }));
  } else {
    const d = r.date ? new Date(`${r.date}T00:00:00`) : new Date();
    d.setHours(hour, minute, 0, 0);
    if (d.getTime() > Date.now()) ids.push(await Notifications.scheduleNotificationAsync({ content, trigger: { type: T.DATE, date: d } }));
  }
  return ids;
}

export async function saveReminder(r: Partial<Reminder> & { title: string }) {
  const full: Reminder = { id: uid(), icon: 'bell', repeat: 'daily', time: 18 * 60, enabled: true, notificationIds: [], ...r };
  const ids = await scheduleReminder(full).catch(() => []);
  useStore.getState().upsertReminder({ ...full, notificationIds: ids });
}

export async function deleteReminder(r: Reminder) {
  await scheduleReminder({ ...r, enabled: false }).catch(() => {});
  useStore.getState().removeReminder(r.id);
}
