// expo-calendar's legacy API is the one Expo Go ships, so it is used here.
import * as Calendar from 'expo-calendar/legacy';

import { useStore } from '@/data/store';
import { dayKey } from '@/data/time';
import type { Session } from '@/data/types';

export async function calendarAllowed() {
  const p = await Calendar.getCalendarPermissionsAsync();
  return p.granted;
}

/** Pull today's events (all visible calendars) onto the deck as meetings. Skips all-day events and ones already imported. */
export async function importCalendarToday(day = dayKey()) {
  if (!(await calendarAllowed())) return 0;
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const own = useStore.getState().settings;
  const ids = cals.filter(c => c.title !== 'Cold Start').map(c => c.id);
  if (!ids.length) return 0;
  const from = new Date(`${day}T00:00:00`), to = new Date(`${day}T23:59:59`);
  const events = await Calendar.getEventsAsync(ids, from, to);
  const { items, addItem } = useStore.getState();
  let n = 0;
  for (const e of events) {
    if (e.allDay || items.some(i => i.extId === e.id)) continue;
    const s = new Date(e.startDate), en = new Date(e.endDate);
    addItem({ title: e.title || 'Event', kind: 'meeting', date: day, start: s.getHours() * 60 + s.getMinutes(), duration: Math.max(5, Math.round((en.getTime() - s.getTime()) / 60000)), extId: e.id });
    n++;
  }
  void own;
  useStore.setState({ lastAdded: undefined });
  return n;
}

async function coldStartCalendarId() {
  const cals = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
  const found = cals.find(c => c.title === 'Cold Start' && c.allowsModifications);
  if (found) return found.id;
  const def = await Calendar.getDefaultCalendarAsync();
  return Calendar.createCalendarAsync({ title: 'Cold Start', color: '#F28208', entityType: Calendar.EntityTypes.EVENT, sourceId: def.source.id, source: def.source, name: 'Cold Start', ownerAccount: 'personal', accessLevel: Calendar.CalendarAccessLevel.OWNER });
}

/** Log a finished focus session to the “Cold Start” calendar (the “pushes focus time out” half of the integration). */
export async function logSessionToCalendar(s: Session) {
  if (!useStore.getState().settings.integrations.appleCalendar) return;
  if (!(await calendarAllowed())) return;
  const id = await coldStartCalendarId();
  await Calendar.createEventAsync(id, { title: `Focus · ${s.title}`, startDate: new Date(s.start), endDate: new Date(s.end), notes: `${s.minutes} min focused with Cold Start` });
}
