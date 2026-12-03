import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Share, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { byHour, dayStory, deckOf, focusIn, focusMin, heatLevel, mondayOffset, monthDays, projectFam, projectHours, sessionsOn, weekDays } from '@/data/derive';
import { useProgress, useToday } from '@/data/hooks';
import { useStore } from '@/data/store';
import { addDays, dayKey, dur, durShort, fromKey, hm, longDay, MONTHS, WEEKDAYS } from '@/data/time';
import { type Token, useTheme } from '@/theme';
import { Bar, Bot, Col, Divider, Dots, Icon, IconBtn, ListRow, NavBar, Panel, Pill, Row, Screen, Segmented, Stat, T } from '@/ui';

const W = 322; // chart width inside a panel on a 402-pt phone; charts scale with viewBox

function AreaChart({ vals, from, to }: { vals: number[]; from: number; to: number }) {
  const { c } = useTheme();
  const v = vals.slice(from, to + 1);
  const max = Math.max(30, ...v);
  const H = 120, n = v.length;
  const pts = v.map((x, i) => [(i / (n - 1)) * W, H - (x / max) * (H - 8)]);
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    d += ` C ${p1[0] + (p2[0] - p0[0]) / 6} ${p1[1] + (p2[1] - p0[1]) / 6}, ${p2[0] - (p3[0] - p1[0]) / 6} ${p2[1] - (p3[1] - p1[1]) / 6}, ${p2[0]} ${p2[1]}`;
  }
  const peak = v.indexOf(Math.max(...v));
  return (
    <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="ar" x1="0" y1="0" x2="0" y2="1">
          <Stop offset={0} stopColor={c['tile/orange/core']} stopOpacity={0.35} />
          <Stop offset={1} stopColor={c['tile/orange/core']} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={`${d} L ${W} ${H} L 0 ${H} Z`} fill="url(#ar)" />
      <Path d={d} stroke={c['tile/orange/core']} strokeWidth={2} fill="none" />
      {v[peak] > 0 ? <Circle cx={pts[peak][0]} cy={pts[peak][1]} r={4} fill={c['tile/orange/core']} stroke={c['card/fill']} strokeWidth={2} /> : null}
    </Svg>
  );
}

function DayReport({ day }: { day: string }) {
  const sessions = useStore(s => s.sessions);
  const items = useStore(s => s.items);
  const goal = useStore(s => s.settings.goalHours) * 60;
  const { streak } = useProgress();
  const deck = deckOf(items, day);
  const min = focusMin(sessions, day);
  const hrs = byHour(sessions, day);
  const peak = hrs.indexOf(Math.max(...hrs));
  const active = hrs.map((v, i) => (v > 0 ? i : -1)).filter(i => i >= 0);
  const from = Math.min(8, active[0] ?? 8), to = Math.max(21, (active[active.length - 1] ?? 21) + 1);
  const st = dayStory(sessions, day, goal);
  const ss = sessionsOn(sessions, day).sort((a, b) => a.start.localeCompare(b.start));
  return (
    <>
      <Col gap={8}>
        <T v="Overline" c="text/tertiary">{longDay(day, { fullMonth: false })}</T>
        <T v="Heading/H1">{st.headline}</T>
      </Col>
      <Row gap={10}>
        <Stat value={durShort(min)} label="Focus" tile="green" />
        <Stat value={`${deck.filter(b => b.done).length}/${deck.length}`} label="Blocks" />
        <Stat value={String(streak)} label="Streak" tile="orange" />
      </Row>
      <Panel>
        <Row between>
          <T v="Label/M" c="text/secondary">Focus by hour</T>
          {hrs[peak] > 0 ? <Pill label={`Peak ${hm(peak * 60)}–${hm(peak * 60 + 60)}`} on h={24} /> : null}
        </Row>
        <AreaChart vals={hrs} from={from} to={to} />
        <Row between>{[from, Math.round(from + (to - from) / 3), Math.round(from + (2 * (to - from)) / 3), to].map(x => <T key={x} v="Body/S" c="text/tertiary">{hm(x * 60, { ampm: true })}</T>)}</Row>
      </Panel>
      <Panel pad={16}>
        <Row gap={12}>
          <Bot pose="stats" size={80} />
          <Col gap={4} style={{ flex: 1 }}>
            <T v="Overline" c="text/tertiary">Written for you</T>
            <T v="Body/M">{st.story}</T>
          </Col>
        </Row>
      </Panel>
      {ss.length ? <ListRow icon="sunrise" title={`First start · ${hm(new Date(ss[0].start).getHours() * 60 + new Date(ss[0].start).getMinutes())}`} sub={`${ss.length} session${ss.length > 1 ? 's' : ''} logged`} h={64} /> : null}
      <ListRow icon="target" title={`Goal · ${Math.round((min / goal) * 100)}%`} sub={min >= goal ? 'Goal met. Warm finish.' : `${dur(goal - min)} short. Tomorrow adds one ${useStore.getState().settings.defaultBlock}-min block.`} h={64} />
    </>
  );
}

function DotHero({ min, sub, change }: { min: number; sub: string; change?: number }) {
  const h = Math.floor(min / 60), m = min % 60;
  return (
    <Col gap={10}>
      <Row gap={6} align="flex-end">
        <Dots value={String(h)} h={64} />
        <T v="Heading/H3" c="text/tertiary">h</T>
        {m ? <><Dots value={String(m)} h={64} /><T v="Heading/H3" c="text/tertiary">m</T></> : null}
      </Row>
      <Row gap={8}>
        <T v="Body/M" c="text/secondary">{sub}</T>
        {change != null && isFinite(change) ? <Pill label={`${change >= 0 ? '+' : ''}${Math.round(change)}%`} on h={24} icon={change >= 0 ? 'trending-up' : 'trending-down'} /> : null}
      </Row>
    </Col>
  );
}

function WeekReport({ day }: { day: string }) {
  const { c } = useTheme();
  const sessions = useStore(s => s.sessions);
  const projects = useStore(s => s.projects);
  const goal = useStore(s => s.settings.goalHours) * 60;
  const days = weekDays(day);
  const vals = days.map(d => focusMin(sessions, d));
  const total = vals.reduce((a, b) => a + b, 0);
  const prev = weekDays(addDays(days[0], -7)).reduce((a, d) => a + focusMin(sessions, d), 0);
  const max = Math.max(goal * 1.2, ...vals);
  const best = vals.indexOf(Math.max(...vals));
  const starts = focusIn(sessions, days[0], days[6]).reduce<Record<string, number>>((acc, s) => { const k = dayKey(new Date(s.start)); const m = new Date(s.start).getHours() * 60 + new Date(s.start).getMinutes(); acc[k] = Math.min(acc[k] ?? 1e4, m); return acc; }, {});
  const sv = Object.values(starts);
  const avg = sv.length ? Math.round(sv.reduce((a, b) => a + b, 0) / sv.length) : null;
  const top = projectHours(sessions, projects, days[0], days[6]);
  const H = 140;
  return (
    <>
      <DotHero min={total} sub="focused this week" change={prev ? ((total - prev) / prev) * 100 : undefined} />
      <Panel>
        <Row between>
          <T v="Label/M" c="text/secondary">Focus by day</T>
          <Row gap={6}><View style={{ width: 16, height: 2, borderTopWidth: 2, borderStyle: 'dashed', borderColor: c['text/tertiary'] }} /><T v="Body/S" c="text/tertiary">Goal {dur(goal)}</T></Row>
        </Row>
        <View style={{ height: H + 20 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: H - (goal / max) * H, borderTopWidth: 1, borderStyle: 'dashed', borderColor: c['text/tertiary'] }} />
          <Row between align="flex-end" style={{ height: H }}>
            {vals.map((v, i) => (
              <Animated.View key={i} entering={FadeInDown.delay(i * 60)} style={{ width: 28, height: Math.max(4, (v / max) * H), borderRadius: 8, backgroundColor: i === best && v ? c['tile/orange/core'] : v ? c['text/primary'] : c['line/subtle'], opacity: i === best || !v ? 1 : 0.3 }} />
            ))}
          </Row>
          <Row between style={{ marginTop: 6 }}>{days.map((d, i) => <View key={d} style={{ width: 28, alignItems: 'center' }}><T v="Body/S" c={d === dayKey() ? 'text/primary' : 'text/tertiary'}>{'MTWTFSS'[i]}</T></View>)}</Row>
        </View>
      </Panel>
      {top.length ? (
        <Panel gap={14}>
          <T v="Label/M" c="text/secondary">Top projects</T>
          {top.slice(0, 4).map(({ p, min }) => (
            <Row key={p.id} gap={12}>
              <Bot shape={p.bot.shape} color={p.bot.color} trait={p.bot.trait} size={40} float={false} />
              <Col gap={8} style={{ flex: 1 }}>
                <Row between><T v="Label/M">{p.name}</T><T v="Numeric/S" c="text/secondary">{durShort(min)}</T></Row>
                <Bar frac={min / top[0].min} fam={projectFam(p)} />
              </Col>
            </Row>
          ))}
        </Panel>
      ) : null}
      <Row gap={10}>
        <Stat value={vals[best] ? WEEKDAYS[fromKey(days[best]).getDay()].slice(0, 3) : '—'} label={vals[best] ? `Best day · ${durShort(vals[best])}` : 'Best day'} />
        <Stat value={avg != null ? hm(avg) : '—'} label="Average start" />
      </Row>
    </>
  );
}

function Donut({ parts }: { parts: { frac: number; color: string }[] }) {
  const S = 132, sw = 22, r = (S - sw) / 2, L = 2 * Math.PI * r;
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((a, x) => a + x.frac, 0));
  return (
    <Svg width={S} height={S}>
      {parts.map((p, i) => (
        <Circle key={i} cx={S / 2} cy={S / 2} r={r} stroke={p.color} strokeWidth={sw} fill="none" strokeDasharray={`${Math.max(0, p.frac * L - 3)} ${L}`} strokeDashoffset={-starts[i] * L} transform={`rotate(-90 ${S / 2} ${S / 2})`} />
      ))}
    </Svg>
  );
}

function MonthReport({ day }: { day: string }) {
  const { c, col } = useTheme();
  const sessions = useStore(s => s.sessions);
  const projects = useStore(s => s.projects);
  const goal = useStore(s => s.settings.goalHours) * 60;
  const { stats, streak } = useProgress();
  const d = fromKey(day);
  const days = monthDays(d.getFullYear(), d.getMonth());
  const vals = days.map(k => focusMin(sessions, k));
  const total = vals.reduce((a, b) => a + b, 0);
  const pd = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  const prev = monthDays(pd.getFullYear(), pd.getMonth()).reduce((a, k) => a + focusMin(sessions, k), 0);
  const best = vals.indexOf(Math.max(...vals));
  const cells: ([string, number] | null)[] = [...Array(mondayOffset(days[0])).fill(null), ...days.map((k, i) => [k, vals[i]] as [string, number])];
  while (cells.length % 7) cells.push(null);
  const top = projectHours(sessions, projects, days[0], days[days.length - 1]);
  const topSum = top.reduce((a, x) => a + x.min, 0);
  const longest = focusIn(sessions, days[0], days[days.length - 1]).reduce((a, s) => (s.minutes > (a?.minutes ?? 0) ? s : a), undefined as undefined | (typeof sessions)[number]);
  const early = focusIn(sessions, days[0], days[days.length - 1]).filter(s => new Date(s.start).getHours() * 60 + new Date(s.start).getMinutes() < 9 * 60 + 30);
  const earlyDays = new Set(early.map(s => s.start.slice(0, 10))).size;
  const active = vals.filter(v => v > 0).length;
  return (
    <>
      <DotHero min={total} sub={`focused in ${MONTHS[d.getMonth()]}`} change={prev ? ((total - prev) / prev) * 100 : undefined} />
      <Panel gap={8}>
        <Row between>
          <T v="Label/M" c="text/secondary">Every day in {MONTHS[d.getMonth()]}</T>
          <Row gap={6}>
            <T v="Body/S" c="text/tertiary">Less</T>
            {[0, 1, 2, 3, 4].map(l => <View key={l} style={{ width: 12, height: 12, borderRadius: 4, backgroundColor: c[`heat/${l}` as Token] }} />)}
            <T v="Body/S" c="text/tertiary">More</T>
          </Row>
        </Row>
        {Array.from({ length: cells.length / 7 }, (_, r) => (
          <Row key={r} between>
            {cells.slice(r * 7, r * 7 + 7).map((x, i) => {
              if (!x) return <View key={i} style={{ width: 36, height: 36 }} />;
              const l = heatLevel(x[1], goal), isBest = x[0] === days[best] && x[1] > 0;
              return <View key={x[0]} style={{ width: 36, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c[`heat/${l}` as Token] }}>{isBest ? <Icon name="star" size={16} c="cta/on" /> : null}</View>;
            })}
          </Row>
        ))}
      </Panel>
      {top.length ? (
        <Panel gap={14}>
          <T v="Label/M" c="text/secondary">Where the hours went</T>
          <Row gap={20}>
            <Donut parts={top.slice(0, 4).map(x => ({ frac: x.min / topSum, color: col(`tile/${projectFam(x.p)}/core`) }))} />
            <Col gap={10} style={{ flex: 1 }}>
              {top.slice(0, 4).map(x => (
                <Row key={x.p.id} gap={8}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: col(`tile/${projectFam(x.p)}/core`) }} />
                  <T v="Body/M" style={{ flex: 1 }} numberOfLines={1}>{x.p.name}</T>
                  <T v="Numeric/S" c="text/secondary">{durShort(x.min)}</T>
                </Row>
              ))}
            </Col>
          </Row>
        </Panel>
      ) : null}
      <Panel pad={[6, 16]} gap={0}>
        <ListRow icon="trophy" title="Longest session" sub={longest ? `${dur(longest.minutes)} · ${fromKey(longest.start.slice(0, 10)).getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}` : 'None yet'} h={56} />
        <Divider />
        <ListRow icon="flame" title="Streak" sub={`${streak} days now · best ${stats.best}`} h={56} />
        <Divider />
        <ListRow icon="folder" title="Top project" sub={top[0] ? `${top[0].p.name} · ${durShort(top[0].min)}` : 'None yet'} h={56} />
      </Panel>
      <Panel>
        <Row gap={12} align="flex-start">
          <Bot pose="stats" size={80} />
          <Col gap={6} style={{ flex: 1 }}>
            <T v="Overline" c="text/tertiary">Written for you</T>
            <T v="Body/M">{active ? `${MONTHS[d.getMonth()]} had ${active} active day${active > 1 ? 's' : ''} and ${dur(total)} of focus. You started before 9:30 on ${earlyDays} day${earlyDays === 1 ? '' : 's'}${prev ? `, ${total >= prev ? 'up' : 'down'} from ${dur(prev)} last month` : ''}.` : 'No focus logged this month yet. One block today starts the story.'}</T>
          </Col>
        </Row>
      </Panel>
    </>
  );
}

export default function Reports() {
  const { date, tab: t0 } = useLocalSearchParams<{ date?: string; tab?: string }>();
  const { today } = useToday();
  const [tab, setTab] = useState(t0 ? Number(t0) : 0);
  const day = date || today;
  const sessions = useStore(s => s.sessions);
  const share = useMemo(() => () => {
    const min = tab === 0 ? focusMin(sessions, day) : tab === 1 ? weekDays(day).reduce((a, d) => a + focusMin(sessions, d), 0) : 0;
    Share.share({ message: `${['Today', 'This week', 'This month'][tab]} on Cold Start: ${dur(min)} focused.` });
  }, [tab, sessions, day]);
  return (
    <Screen scroll gap={18}>
      <NavBar title={tab === 0 ? 'Daily report' : 'Reports'} right={<IconBtn icon="share" onPress={share} />} />
      <Segmented items={['Day', 'Week', 'Month']} value={tab} onChange={setTab} />
      {tab === 0 ? <DayReport day={day} /> : tab === 1 ? <WeekReport day={day} /> : <MonthReport day={day} />}
    </Screen>
  );
}
