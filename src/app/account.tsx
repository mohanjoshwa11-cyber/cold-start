import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { Alert, TextInput } from 'react-native';

import { syncConfigured } from '@/config';
import { useNow } from '@/data/hooks';
import { newShortcutsKey, QUICK_ADD_URL, signIn, signOut, signUp, syncNow, useSync } from '@/services/sync';
import { useTheme } from '@/theme';
import { Glyph, Button, Col, Divider, ListRow, NavBar, Panel, Row, Screen, T, textStyle } from '@/ui';

function ago(t: number | undefined, now: number) {
  if (!t) return 'Not yet';
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 10) return 'Just now';
  if (s < 60) return `${s} sec ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}

export default function Account() {
  const { c } = useTheme();
  const { email, userId, busy, lastSync, error } = useSync();
  const now = useNow(5000);
  const [addr, setAddr] = useState('');
  const [pass, setPass] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('up');
  const [working, setWorking] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  const makeKey = async () => {
    try { const k = await newShortcutsKey(); setKey(k); await Clipboard.setStringAsync(k); }
    catch (err) { Alert.alert('Couldn’t make a key', err instanceof Error ? err.message : String(err)); }
  };
  const askKey = () => Alert.alert('Make a Shortcuts key?', 'Shortcuts with your old key stop working until you paste the new one.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Make key', onPress: makeKey }]);

  const input = [textStyle('Heading/H3'), { color: c['text/primary'], paddingVertical: 8 }];

  const submit = async () => {
    const e = addr.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) return Alert.alert('Check your email', 'That address doesn’t look right.');
    if (pass.length < 8) return Alert.alert('Password too short', 'Use at least 8 characters.');
    setWorking(true);
    try { await (mode === 'up' ? signUp(e, pass) : signIn(e, pass)); setPass(''); }
    catch (err) { Alert.alert(mode === 'up' ? 'Couldn’t create the account' : 'Couldn’t sign in', err instanceof Error ? err.message : String(err)); }
    finally { setWorking(false); }
  };

  return (
    <Screen scroll gap={20}>
      <NavBar title="Sync" />
      <Panel tile="blue" pad={16}>
        <Row gap={12}>
          <Glyph icon="cloud" size={80} tile />
          <Col gap={2} style={{ flex: 1 }}>
            <T v="Title/M" c="text/on-tile">{userId ? 'Synced and backed up' : 'Keep it everywhere'}</T>
            <T v="Body/S" c="text/on-tile-2">{userId ? 'Changes save to your account within seconds.' : 'Sign in to back up your deck and use it on more than one phone.'}</T>
          </Col>
        </Row>
      </Panel>

      {!syncConfigured ? (
        <Panel><T v="Body/M" c="text/secondary">Sync isn’t switched on in this version yet.</T></Panel>
      ) : userId ? (
        <>
          <Panel pad={[4, 16]} gap={0}>
            <ListRow icon="mail" title="Signed in" sub={email} h={60} />
            <Divider />
            <ListRow icon="cloud" title="Last synced" right={busy ? 'Syncing…' : ago(lastSync, now)} h={52} />
            <Divider />
            <ListRow icon="refresh-cw" title="Sync now" chev h={52} onPress={() => syncNow()} />
          </Panel>
          <Col gap={8}>
            <T v="Overline" c="text/tertiary">Siri, Action button and photo text</T>
            <Panel gap={10}>
              <T v="Body/M" c="text/secondary">Apple Shortcuts can add tasks for you with this key: say “Hey Siri, add to Cold Start”, press the Action button, or snap a page of notes.</T>
              {key ? (
                <>
                  <T v="Body/S" c="text/primary" selectable>{key}</T>
                  <T v="Body/S" c="text/tertiary">Copied. Paste it into your Shortcut. It’s shown only once.</T>
                  <Button label="Copy the web address too" variant="Ghost" size="M" full onPress={() => Clipboard.setStringAsync(QUICK_ADD_URL)} />
                </>
              ) : (
                <Button label="Make Shortcuts key" variant="Secondary" size="M" full onPress={askKey} />
              )}
            </Panel>
          </Col>
          {error ? <T v="Body/S" c="text/secondary">Last try failed: {error}. It retries on its own.</T> : null}
          <Button label="Sign out" variant="Secondary" full onPress={() => Alert.alert('Sign out?', 'Your data stays on this phone. It stops syncing until you sign in again.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => signOut() }])} />
        </>
      ) : (
        <>
          <Panel gap={6}>
            <T v="Overline" c="text/tertiary">Email</T>
            <TextInput value={addr} onChangeText={setAddr} placeholder="you@example.com" placeholderTextColor={c['text/tertiary']} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" returnKeyType="next" style={input} />
            <Divider />
            <T v="Overline" c="text/tertiary">Password</T>
            <TextInput value={pass} onChangeText={setPass} placeholder="At least 8 characters" placeholderTextColor={c['text/tertiary']} secureTextEntry autoCapitalize="none" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} textContentType={mode === 'up' ? 'newPassword' : 'password'} returnKeyType="go" onSubmitEditing={submit} style={input} />
          </Panel>
          <Button label={working ? 'One moment…' : mode === 'up' ? 'Create account' : 'Sign in'} full disabled={working} onPress={submit} />
          <Button label={mode === 'up' ? 'I already have an account' : 'Create a new account'} variant="Ghost" full onPress={() => setMode(mode === 'up' ? 'in' : 'up')} />
          <T v="Body/S" c="text/tertiary" align="center">Your data already on this phone is kept and uploaded when you sign in.</T>
        </>
      )}
    </Screen>
  );
}
