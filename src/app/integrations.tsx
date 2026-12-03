import { useState } from 'react';
import { Alert, View } from 'react-native';
import * as Calendar from 'expo-calendar/legacy';

import { useStore } from '@/data/store';
import { importCalendarToday } from '@/services/calendar';
import { useTheme } from '@/theme';
import { Glyph, Button, Col, ListRow, NavBar, Panel, Pill, Row, Screen, SecHead, T, Toggle } from '@/ui';

function Later() {
  const { c } = useTheme();
  return <View style={{ height: 28, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', backgroundColor: c['accent/soft'] }}><T v="Label/S" c="text/tertiary">App Store build</T></View>;
}

export default function Integrations() {
  const s = useStore(st => st.settings);
  const set = useStore(st => st.set);
  const [busy, setBusy] = useState(false);
  const cal = s.integrations.appleCalendar;
  const toggleCal = async (v: boolean) => {
    if (v) {
      const r = await Calendar.requestCalendarPermissionsAsync().catch(() => ({ granted: false }));
      if (!r.granted) { Alert.alert('Calendar access is off', 'Allow Calendars for Expo Go in iOS Settings to connect.'); return; }
    }
    set({ integrations: { ...s.integrations, appleCalendar: v }, importCalendar: v });
  };
  const importNow = async () => { setBusy(true); const n = await importCalendarToday().catch(() => 0); setBusy(false); Alert.alert(n ? `Added ${n} event${n === 1 ? '' : 's'} to today's deck` : 'No new events today'); };
  return (
    <Screen scroll gap={18}>
      <NavBar title="Integrations" />
      <Panel pad={14}>
        <Row gap={12}>
          <Glyph icon="cloud" size={80} />
          <T v="Body/M" c="text/secondary" style={{ flex: 1 }}>Your deck pulls meetings in and pushes focus time out.</T>
        </Row>
      </Panel>
      <View>
        <SecHead title="Calendars" />
        <ListRow icon="calendar" title="Apple Calendar" sub={cal ? 'Two-way · meetings in, focus out' : 'Off'} right={cal ? <Pill label="On" on h={28} /> : <Toggle on={false} onChange={toggleCal} />} onPress={cal ? () => Alert.alert('Disconnect Apple Calendar?', undefined, [{ text: 'Cancel', style: 'cancel' }, { text: 'Disconnect', style: 'destructive', onPress: () => toggleCal(false) }]) : undefined} />
        <ListRow icon="globe" title="Google Calendar" sub="Add your Google account in iOS Settings › Calendar, and it comes in through Apple Calendar" />
        {cal ? <Button label={busy ? 'Importing…' : "Import today's events now"} variant="Secondary" full onPress={importNow} disabled={busy} /> : null}
      </View>
      <View>
        <SecHead title="Voice & shortcuts" />
        <ListRow icon="mic" title="Siri & Shortcuts" sub="“Start my next block”" right={<Later />} />
        <ListRow icon="mic" title="Alexa" sub="“What’s next on my deck?”" right={<Later />} />
        <ListRow icon="smartphone" title="iOS Focus sync" sub="Focus mode on during blocks" right={<Later />} />
      </View>
      <View>
        <SecHead title="Work status" />
        <ListRow icon="message-circle" title="Slack status" sub="Shows “Focusing until 11:20”" right={<Later />} />
      </View>
      <Col gap={4}>
        <T v="Body/S" c="text/tertiary">Siri, Focus sync, widgets and Live Activities need Cold Start’s own App Store build (Apple Developer account). Everything else works in Expo Go today.</T>
      </Col>
    </Screen>
  );
}
