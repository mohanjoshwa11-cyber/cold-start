import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, type TextInputInstance, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/data/store';
import { dayKey, nowMinutes } from '@/data/time';
import { findSlot, parseQuick, slotHint } from '@/services/parse';
import { saveReminder } from '@/services/notify';
import { shadow, useTheme } from '@/theme';
import { Bot, Button, Chip, Handle, Row, T, successH, textStyle } from '@/ui';

type Mode = 'auto' | 'focus' | 'reminder' | 'habit';

export default function QuickAdd() {
  const { c, dark } = useTheme();
  const ins = useSafeAreaInsets();
  const params = useLocalSearchParams<{ text?: string; mode?: Mode; date?: string }>();
  const [text, setText] = useState(params.text || '');
  const [mode, setMode] = useState<Mode>(params.mode || 'auto');
  const projects = useStore(s => s.projects);
  const items = useStore(s => s.items);
  const settings = useStore(s => s.settings);
  const input = useRef<TextInputInstance>(null);

  const y = useSharedValue(600), o = useSharedValue(0);
  useEffect(() => { y.value = withSpring(0, { stiffness: 300, damping: 30 }); o.value = withTiming(1, { duration: 250 }); const t = setTimeout(() => input.current?.focus(), 150); return () => clearTimeout(t); }, [y, o]);
  const close = () => { o.value = withTiming(0, { duration: 200 }); y.value = withTiming(600, { duration: 240 }, () => runOnJS(router.back)()); };
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: o.value }));

  const today = dayKey();
  const p = useMemo(() => {
    const r = parseQuick(text, projects, settings.defaultBlock, params.date || today);
    if (mode === 'focus') { r.kind = 'focus'; if (!/min|h\b/.test(text)) r.duration = settings.defaultBlock; }
    if (mode === 'reminder') r.kind = 'reminder';
    if (mode === 'habit') r.kind = 'habit';
    // give timed kinds a slot when no time was said
    if (r.start == null && (r.kind === 'focus' || r.kind === 'meeting' || params.date)) {
      const date = r.date || params.date || today;
      const s = findSlot(items, date, r.duration, date === today ? nowMinutes() + 5 : settings.wake, settings.wake, settings.windDown);
      if (s != null) { r.start = s; r.date = date; }
    }
    return r;
  }, [text, projects, settings, items, mode, today, params.date]);
  const understood = text.trim().length > 2 && p.title.length > 0;
  const chips = understood ? parseQuick(text, projects, settings.defaultBlock, today).chips : [];

  const add = async () => {
    if (!understood) return;
    successH();
    if (p.kind === 'reminder') {
      await saveReminder({ title: p.title, icon: 'bell', repeat: 'once', time: p.start ?? nowMinutes() + 60, date: p.date || today });
    } else if (p.kind === 'habit') {
      useStore.getState().addHabit({ title: p.title });
    } else {
      useStore.getState().addItem({ title: p.title, kind: p.kind, date: p.date, start: p.start, duration: p.duration, projectId: p.projectId });
    }
    close();
  };

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: c['state/scrim'] }, scrim]}>
        <Pressable style={{ flex: 1 }} onPress={close} />
      </Animated.View>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }} pointerEvents="box-none">
        <Animated.View style={[{ backgroundColor: c['bg/elevated'], borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingTop: 10, paddingHorizontal: 20, paddingBottom: Math.max(ins.bottom, 12) + 4, gap: 14, borderWidth: 1, borderColor: c['line/subtle'] }, shadow(dark, dark ? 0.6 : 0.14, -24, 60), sheet]}>
          <Handle />
          <Row between>
            <T v="Overline" c="text/tertiary">New block</T>
            <T v="Label/M" c="text/secondary" onPress={close} suppressHighlighting>Cancel</T>
          </Row>
          <TextInput
            ref={input}
            value={text}
            onChangeText={setText}
            placeholder="What needs doing?"
            placeholderTextColor={c['text/tertiary']}
            style={[textStyle('Heading/H3'), { color: c['text/primary'], paddingVertical: 4, minHeight: 36 }]}
            returnKeyType="done"
            onSubmitEditing={add}
            selectionColor={c['tile/orange/core']}
          />
          <Row gap={8} wrap>
            {understood
              ? chips.map(x => <Chip key={x} label={x} on />)
              : ([['focus', 'Focus · ' + settings.defaultBlock + ' min'], ['reminder', 'Reminder'], ['habit', 'Habit']] as const).map(([m, l]) => (
                  <Chip key={m} label={l} on={mode === m} onPress={() => setMode(mode === m ? 'auto' : m)} />
                ))}
          </Row>
          {understood ? (
            <Row gap={8}>
              <Bot pose="capture" size={40} float={false} />
              <T v="Body/S" c="text/secondary" style={{ flex: 1 }}>
                {p.kind === 'reminder' ? 'Understood. Cold Start will nudge you then.' : p.kind === 'habit' ? 'Understood. It joins your habits, checked off once a day.' : p.start != null && p.date ? `Understood. ${slotHint(items, p.date, p.start)}` : 'Understood. It goes on your to-do list. Drag it onto the deck later to give it a time.'}
              </T>
            </Row>
          ) : null}
          <Button label={understood ? (p.kind === 'reminder' ? 'Add reminder' : p.kind === 'habit' ? 'Add habit' : p.start != null ? 'Add to deck' : 'Add to to-do') : 'Add'} variant={understood ? 'Primary' : 'Secondary'} full onPress={add} disabled={!understood} />
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}
