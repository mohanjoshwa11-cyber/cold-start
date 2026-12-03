import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { todosOf } from '@/data/derive';
import { useProgress, useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { hm, relDay } from '@/data/time';
import { shadow, softShadow, type TileFam, useTheme } from '@/theme';
import { Bot, Divider, Handle, Icon, IconBtn, Press, Row, SecHead, T, TaskRow } from '@/ui';
import { soundOf } from '@/services/sound';

export default function Menu() {
  const { c, dark } = useTheme();
  const ins = useSafeAreaInsets();
  const items = useStore(s => s.items);
  const habits = useStore(s => s.habits);
  const projects = useStore(s => s.projects);
  const reminders = useStore(s => s.reminders);
  const sound = useStore(s => s.settings.sound);
  const toggle = useStore(s => s.toggleItem);
  const { streak } = useProgress();
  const { today } = useToday();
  const y = useSharedValue(-700), o = useSharedValue(0);
  useEffect(() => { y.value = withSpring(0, { stiffness: 300, damping: 30 }); o.value = withTiming(1, { duration: 300 }); }, [y, o]);
  const close = (then?: Href) => {
    o.value = withTiming(0, { duration: 250 });
    y.value = withTiming(-700, { duration: 280 }, () => runOnJS(finish)(then));
  };
  const finish = (then?: Href) => { router.back(); if (then) setTimeout(() => router.push(then), 10); };
  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const scrim = useAnimatedStyle(() => ({ opacity: o.value }));

  const open = todosOf(items).filter(i => !i.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.start ?? 1e4) - (b.start ?? 1e4));
  const doneToday = habits.filter(h => h.checks.includes(today)).length;
  const remToday = reminders.filter(r => r.enabled && (r.repeat !== 'once' || r.date === today)).length;
  const ICOL: Record<string, TileFam> = { Habits: 'green', Projects: 'pink', Reminders: 'orange', Calendar: 'blue', Reports: 'green', Rewards: 'orange', Sounds: 'blue' };
  const tiles: [string, string, string, Href][] = [
    ['repeat', 'Habits', habits.length ? `${doneToday} of ${habits.length} today` : 'Start one', '/habits'],
    ['folder', 'Projects', `${projects.filter(p => p.status === 'active').length} active`, '/projects'],
    ['bell', 'Reminders', remToday ? `${remToday} today` : 'None today', '/reminders'],
    ['calendar', 'Calendar', 'Day · week · month', '/calendar'],
    ['chart', 'Reports', 'Written for you', '/reports'],
    ['flag', 'Rewards', `${streak}-day streak`, '/rewards'],
    ['music', 'Sounds', soundOf(sound).title, '/sounds'],
    ['user', 'Profile', 'Settings · data', '/profile'],
  ];

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[{ position: 'absolute', inset: 0, backgroundColor: c['state/scrim'] }, scrim]}>
        <Pressable style={{ flex: 1 }} onPress={() => close()} />
      </Animated.View>
      <Animated.View style={[{ backgroundColor: c['bg/elevated'], borderBottomLeftRadius: 36, borderBottomRightRadius: 36, paddingTop: ins.top + 8, paddingHorizontal: 20, paddingBottom: 16, gap: 16, borderWidth: 1, borderColor: c['line/subtle'] }, shadow(dark, dark ? 0.6 : 0.14, 24, 60), sheet]}>
        <Row between>
          <Row gap={10}>
            <Bot pose="hello" size={40} float={false} />
            <T v="Heading/H2">Menu</T>
          </Row>
          <IconBtn icon="x" onPress={() => close()} />
        </Row>
        <View>
          <SecHead title={`To-do · ${open.length} left`} action="See all" onAction={() => close('/todo')} />
          {open.slice(0, 3).map(i => (
            <TaskRow key={i.id} title={i.title} meta={i.start != null ? hm(i.start, { ampm: true }) : i.date ? relDay(i.date, today) : ''} done={i.done} onToggle={() => toggle(i.id)} onPress={() => close({ pathname: '/item/[id]', params: { id: i.id } })} />
          ))}
          {!open.length ? <T v="Body/M" c="text/tertiary" style={{ paddingVertical: 12 }}>Nothing on your list. Add one from the deck.</T> : null}
        </View>
        <Divider />
        {[0, 2, 4, 6].map(r => (
          <Row key={r} gap={10}>
            {tiles.slice(r, r + 2).map(([ic, title, sub, href]) => (
              <Press key={title} onPress={() => close(href)} style={[{ flex: 1, padding: 14, gap: 10, borderRadius: 24, backgroundColor: c['surface/raised'] }, softShadow(dark)]}>
                <View style={{ width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: ICOL[title] ? c[`tile/${ICOL[title]}/core`] : c['accent/500'] }}>
                  <Icon name={ic} size={18} c={ICOL[title] ? 'text/on-tile' : 'accent/on'} />
                </View>
                <View style={{ gap: 2 }}>
                  <T v="Label/M">{title}</T>
                  <T v="Body/S" c="text/tertiary" numberOfLines={1}>{sub}</T>
                </View>
              </Press>
            ))}
          </Row>
        ))}
        <Handle />
      </Animated.View>
    </View>
  );
}
