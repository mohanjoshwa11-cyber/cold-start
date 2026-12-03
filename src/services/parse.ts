import { addDays, dayKey, dur, hm, nowMinutes, relDay } from '@/data/time';
import type { Item, Kind, Project } from '@/data/types';

export interface Parsed {
  title: string;
  kind: Kind;
  date?: string;
  start?: number;
  duration: number;
  projectId?: string;
  chips: string[];
}

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/** Understands “Call mom at 6 pm”, “Gym tomorrow 7am 45 min”, “Deep work 50 min #thesis”, “Remind me to pay rent Friday”. */
export function parseQuick(text: string, projects: Project[], defaultBlock = 50, today = dayKey()): Parsed {
  let s = ' ' + text.trim() + ' ';
  const take = (re: RegExp) => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };

  let kind: Kind = 'task';
  if (take(/\bremind me( to)?\b/i)) kind = 'reminder';

  let duration: number | undefined;
  const dm = take(/\b(?:for )?(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minutes)\b/i);
  if (dm) duration = Math.round(parseFloat(dm[1]) * (/^h/i.test(dm[2]) ? 60 : 1));

  let date: string | undefined;
  if (take(/\btoday\b|\btonight\b/i)) date = today;
  else if (take(/\btomorrow\b|\btmrw\b/i)) date = addDays(today, 1);
  else {
    const wd = take(new RegExp(`\\b(?:on |next )?(${DAYS.join('|')}|${DAYS.map(d => d.slice(0, 3)).join('|')})\\b`, 'i'));
    if (wd) {
      const idx = DAYS.findIndex(d => d.startsWith(wd[1].toLowerCase().slice(0, 3)));
      const cur = new Date().getDay();
      date = addDays(today, ((idx - cur + 7) % 7) || 7);
    }
  }

  let start: number | undefined;
  const tm = take(/\b(?:at |@ ?)?(\d{1,2})(?::(\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)\b/i) || take(/\b(?:at |@ ?)(\d{1,2})(?::(\d{2}))?\b/i) || take(/\b(?:at )?(\d{1,2}):(\d{2})\b/i);
  if (tm) {
    let h = parseInt(tm[1], 10);
    const m = tm[2] ? parseInt(tm[2], 10) : 0;
    const ap = tm[3]?.toLowerCase();
    if (ap?.startsWith('p') && h < 12) h += 12;
    if (ap?.startsWith('a') && h === 12) h = 0;
    if (!ap && h < 7) h += 12; // “at 6” means 6 PM
    start = h * 60 + m;
  } else if (take(/\b(?:at )?noon\b/i)) start = 12 * 60;
  else if (take(/\bthis evening\b|\bevening\b/i)) start = 18 * 60;
  else if (take(/\bthis morning\b|\bmorning\b/i)) start = 9 * 60;

  let projectId: string | undefined;
  const pm = take(/#(\w+)/);
  if (pm) projectId = projects.find(p => p.name.toLowerCase().replace(/\s+/g, '').startsWith(pm[1].toLowerCase()))?.id;
  if (!projectId) projectId = projects.find(p => p.status === 'active' && new RegExp(`\\b${p.name.split(' ')[0]}\\b`, 'i').test(s))?.id;

  const t = s.replace(/\s+/g, ' ').replace(/\b(at|on|for)\s*$/i, '').trim();
  const lower = t.toLowerCase();
  if (kind === 'task') {
    if (/\b(deep work|focus|write|writing|study|research|design|code|draft)\b/.test(lower)) kind = 'focus';
    else if (/\b(meeting|sync|standup|stand-up|interview|1:1|call with|review with)\b/.test(lower)) kind = 'meeting';
  }
  if (start != null && !date) date = start > nowMinutes() ? today : addDays(today, 1);
  const d = duration ?? (kind === 'focus' ? defaultBlock : kind === 'meeting' ? 30 : 15);
  const title = t ? t[0].toUpperCase() + t.slice(1) : '';

  const chips: string[] = [];
  if (date || start != null) chips.push(`${relDay(date || today, today)}${start != null ? ' · ' + hm(start, { ampm: true }) : ''}`);
  chips.push(dur(d));
  chips.push(kind === 'task' ? 'Task' : kind[0].toUpperCase() + kind.slice(1));
  if (projectId) chips.push(projects.find(p => p.id === projectId)!.name);
  return { title, kind, date, start, duration: d, projectId, chips };
}

/** First free slot of `duration` minutes on a day, after `from`, between the user's wake and wind-down. */
export function findSlot(items: Item[], date: string, duration: number, from: number, wake: number, windDown: number) {
  const busy = items.filter(i => i.date === date && i.start != null).map(i => [i.start!, i.start! + i.duration] as const).sort((a, b) => a[0] - b[0]);
  let t = Math.max(from, wake);
  t = Math.ceil(t / 5) * 5;
  for (const [a, b] of busy) {
    if (t + duration <= a) break;
    if (b > t) t = Math.ceil(b / 5) * 5;
  }
  return t + duration <= Math.max(windDown, t + duration) ? t : undefined;
}

export function slotHint(items: Item[], date: string, start: number) {
  const before = items.filter(i => i.date === date && i.start != null && i.start + i.duration <= start).sort((a, b) => b.start! - a.start!)[0];
  return `It goes in the free slot at ${hm(start, { ampm: true })}${before ? `, after ${before.title}` : ''}.`;
}
