export const pad = (n: number) => String(n).padStart(2, '0');

export function dayKey(d: Date = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function fromKey(k: string) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(k: string, n: number) {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export const nowMinutes = (d = new Date()) => d.getHours() * 60 + d.getMinutes();

/** 9:30 · 2 PM style used across the design */
export function hm(min: number, o: { ampm?: boolean } = {}) {
  const h = Math.floor(min / 60) % 24, m = Math.round(min % 60);
  const h12 = h % 12 || 12;
  if (o.ampm) return m ? `${h12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}` : `${h12} ${h < 12 ? 'AM' : 'PM'}`;
  return `${h12}:${pad(m)}`;
}
export function dur(min: number) {
  min = Math.round(min);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h}h ${m}m` : `${h} h`;
}
export function durShort(min: number) {
  min = Math.round(min);
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h ${pad(m)}m`.replace(' 00m', '') : `${m}m`;
}
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const MON_SHORT = MONTHS.map(m => m.slice(0, 3));

/** Thursday 17 Dec */
export function longDay(k: string, o: { year?: boolean; fullMonth?: boolean } = {}) {
  const d = fromKey(k);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${o.fullMonth ? MONTHS[d.getMonth()] : MON_SHORT[d.getMonth()]}${o.year ? ' ' + d.getFullYear() : ''}`;
}
export function relDay(k: string, today = dayKey()) {
  if (k === today) return 'Today';
  if (k === addDays(today, 1)) return 'Tomorrow';
  if (k === addDays(today, -1)) return 'Yesterday';
  const diff = (fromKey(k).getTime() - fromKey(today).getTime()) / 864e5;
  if (diff > 0 && diff < 7) return WEEKDAYS[fromKey(k).getDay()].slice(0, 3);
  if (diff >= 7 && diff < 14) return 'Next week';
  const d = fromKey(k);
  return `${d.getDate()} ${MON_SHORT[d.getMonth()]}`;
}
/** Monday of the week containing k */
export function weekStart(k: string) {
  const d = fromKey(k);
  const off = (d.getDay() + 6) % 7;
  return addDays(k, -off);
}
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
