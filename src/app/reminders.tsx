import { useState } from 'react';
import { Alert, TextInput, View } from 'react-native';

import { ChoiceSheet, Sheet, TimeSheet } from '@/components/Sheet';
import { useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { fromKey, hm, WEEKDAYS } from '@/data/time';
import type { Reminder } from '@/data/types';
import { deleteReminder, ensurePermission, saveReminder, scheduleReminder } from '@/services/notify';
import { useTheme } from '@/theme';
import { Glyph, Button, Chip, Col, IconBtn, ListRow, NavBar, Panel, Row, Screen, SecHead, Segmented, T, Toggle, textStyle } from '@/ui';

const ICONS = ['bell', 'phone', 'droplets', 'moon', 'dumbbell', 'coffee', 'book-open', 'mail'];
export function repeatLabel(r: Reminder) {
  if (r.repeat === 'daily') return `${hm(r.time, { ampm: true })} · daily`;
  if (r.repeat === 'weekly') return `${hm(r.time, { ampm: true })} · every ${WEEKDAYS[r.weekday ?? 0]}`;
  if (r.repeat === 'interval') return `Every ${r.everyHours} h · ${hm(r.time, { ampm: true })}–${hm(r.until ?? 19 * 60, { ampm: true })}`;
  return `${hm(r.time, { ampm: true })}${r.date ? ' · ' + fromKey(r.date).toDateString().slice(0, 10) : ''}`;
}
const firesOn = (r: Reminder, day: string) => r.enabled && (r.repeat === 'daily' || r.repeat === 'interval' || (r.repeat === 'weekly' && fromKey(day).getDay() === r.weekday) || (r.repeat === 'once' && r.date === day));

export default function Reminders() {
  const { c } = useTheme();
  const reminders = useStore(s => s.reminders);
  const notify = useStore(s => s.settings.notify);
  const set = useStore(s => s.set);
  const { today } = useToday();

  const [tab, setTab] = useState(0);
  const [edit, setEdit] = useState<Reminder | 'new' | null>(null);
  const [form, setForm] = useState<Partial<Reminder>>({});
  const [sheet, setSheet] = useState<null | 'time' | 'repeat' | 'day'>(null);

  const { now } = useToday();
  const todays = reminders.filter(r => firesOn(r, today));
  const nextUp = todays.filter(r => r.time > now).sort((a, b) => a.time - b.time)[0];
  const list = tab === 0 ? todays : tab === 1 ? reminders.filter(r => r.enabled && r.repeat !== 'once') : reminders;

  const toggle = async (r: Reminder, enabled: boolean) => {
    const ids = await scheduleReminder({ ...r, enabled }).catch(() => []);
    useStore.getState().upsertReminder({ ...r, enabled, notificationIds: ids });
  };
  const open = (r: Reminder | 'new') => { setEdit(r); setForm(r === 'new' ? { title: '', icon: 'bell', repeat: 'daily', time: 18 * 60, weekday: new Date().getDay(), everyHours: 2, until: 19 * 60 } : { ...r }); };
  const save = async () => {
    if (!form.title?.trim()) return;
    if (!(await ensurePermission())) Alert.alert('Notifications are off', 'Turn them on for Expo Go in iOS Settings so reminders can reach you.');
    await saveReminder({ ...(edit !== 'new' && edit ? edit : {}), ...form, title: form.title.trim(), date: form.repeat === 'once' ? today : undefined } as Reminder);
    setEdit(null);
  };

  return (
    <Screen scroll gap={18}>
      <NavBar title="Reminders" right={<IconBtn icon="plus" onPress={() => open('new')} />} />
      <Panel pad={14}>
        <Row gap={12}>
          <Glyph icon="bell" size={80} />
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Title/M">{nextUp ? `Next nudge at ${hm(nextUp.time, { ampm: true })}` : 'No more nudges today'}</T>
            <T v="Body/S" c="text/tertiary">{nextUp ? `${nextUp.title} · ${repeatLabel(nextUp)}` : `${reminders.filter(r => r.enabled).length} reminders on`}</T>
          </Col>
        </Row>
      </Panel>
      <Segmented items={['Today', 'Scheduled', 'All']} value={tab} onChange={setTab} />
      <View>
        <SecHead title={['Today', 'Scheduled', 'All'][tab]} />
        {list.map(r => <ListRow key={r.id} icon={r.icon} title={r.title} sub={repeatLabel(r)} right={<Toggle on={r.enabled} onChange={v => toggle(r, v)} />} onPress={() => open(r)} />)}
        {!list.length ? <T v="Body/M" c="text/tertiary" style={{ paddingVertical: 12 }}>Nothing here. Tap + to add a reminder.</T> : null}
      </View>
      <View>
        <SecHead title="Smart nudges" />
        <ListRow icon="zap" title="Start nudge" sub="If a block hasn’t started 2 min in" right={<Toggle on={notify.startNudge} onChange={v => set({ notify: { ...notify, startNudge: v } })} />} />
        <ListRow icon="flame" title="Streak at risk" sub="At 9 PM if nothing is logged" right={<Toggle on={notify.streakRisk} onChange={v => set({ notify: { ...notify, streakRisk: v } })} />} />
        <ListRow icon="bell-ring" title="Block ending" sub="5 min before the end" right={<Toggle on={notify.blockEnding} onChange={v => set({ notify: { ...notify, blockEnding: v } })} />} />
      </View>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit === 'new' ? 'New reminder' : 'Reminder'}>
        <TextInput value={form.title} onChangeText={title => setForm({ ...form, title })} placeholder="Call mom" placeholderTextColor={c['text/tertiary']} autoFocus={edit === 'new'} style={[textStyle('Heading/H3'), { color: c['text/primary'] }]} />
        <Row gap={8} wrap>
          {ICONS.map(i => <Chip key={i} label="" icon={i} on={form.icon === i} onPress={() => setForm({ ...form, icon: i })} />)}
        </Row>
        <Row gap={8} wrap>
          <Chip label={hm(form.time ?? 0, { ampm: true })} on onPress={() => setSheet('time')} />
          <Chip label={{ once: 'Once, today', daily: 'Every day', weekly: 'Every week', interval: `Every ${form.everyHours} h` }[form.repeat || 'daily']} on onPress={() => setSheet('repeat')} />
          {form.repeat === 'weekly' ? <Chip label={WEEKDAYS[form.weekday ?? 0]} on onPress={() => setSheet('day')} /> : null}
        </Row>
        <Button label="Save" full onPress={save} disabled={!form.title?.trim()} />
        {edit && edit !== 'new' ? <Button label="Delete" variant="Ghost" full onPress={() => { deleteReminder(edit); setEdit(null); }} /> : null}
        <TimeSheet open={sheet === 'time'} value={form.time ?? 0} onClose={() => setSheet(null)} onSave={time => setForm(f => ({ ...f, time }))} />
        <ChoiceSheet open={sheet === 'repeat'} title="Repeat" value={form.repeat === 'interval' ? `i${form.everyHours}` : form.repeat || 'daily'} onClose={() => setSheet(null)}
          options={[{ label: 'Once, today', value: 'once' }, { label: 'Every day', value: 'daily' }, { label: 'Every week', value: 'weekly' }, { label: 'Every 1 h', value: 'i1' }, { label: 'Every 2 h', value: 'i2' }, { label: 'Every 3 h', value: 'i3' }]}
          onPick={v => setForm(f => (v.startsWith('i') ? { ...f, repeat: 'interval', everyHours: Number(v.slice(1)) } : { ...f, repeat: v as Reminder['repeat'] }))} />
        <ChoiceSheet open={sheet === 'day'} title="Day" value={form.weekday ?? 0} onClose={() => setSheet(null)} options={[1, 2, 3, 4, 5, 6, 0].map(d => ({ label: WEEKDAYS[d], value: d }))} onPick={weekday => setForm(f => ({ ...f, weekday }))} />
      </Sheet>
    </Screen>
  );
}
