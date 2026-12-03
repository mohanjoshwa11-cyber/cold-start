export type Kind = 'focus' | 'task' | 'meeting' | 'habit' | 'reminder' | 'break';
export type BotColor = 'green' | 'blue' | 'pink' | 'orange' | 'amber' | 'coral' | 'slate' | 'theme';
export type BotShape = 'boot' | 'sprout' | 'dash' | 'bloom' | 'ember' | 'bean' | 'tile' | 'spark';
export type BotTrait = 'leaf' | 'antenna' | 'feet' | 'petal' | 'ears' | 'orbit';

export interface Subtask { id: string; title: string; done: boolean }

/** Anything on the deck or the to-do list. With date + start it is a timed block on the deck. */
export interface Item {
  id: string;
  title: string;
  kind: Kind;
  projectId?: string;
  date?: string; // YYYY-MM-DD
  start?: number; // minutes from midnight
  duration: number; // minutes
  done: boolean;
  doneAt?: string; // ISO
  subtasks: Subtask[];
  priority?: 'high' | 'normal';
  extId?: string; // calendar event it came from
  createdAt: string;
}

export interface Session {
  id: string;
  itemId?: string;
  projectId?: string;
  title: string;
  kind: 'focus' | 'break';
  start: string; // ISO
  end: string; // ISO
  minutes: number;
  sound?: string;
}

export interface Habit {
  id: string;
  title: string;
  icon: string;
  perWeek: number; // 7 = daily
  checks: string[]; // YYYY-MM-DD
  createdAt: string;
}

export interface Project {
  id: string;
  name: string;
  bot: { shape: BotShape; color: BotColor; trait: BotTrait };
  status: 'active' | 'someday' | 'done';
  due?: string;
  createdAt: string;
}

export interface Reminder {
  id: string;
  title: string;
  icon: string;
  repeat: 'once' | 'daily' | 'weekly' | 'interval';
  time: number; // minutes from midnight
  date?: string; // for once
  weekday?: number; // 0 = Sunday, for weekly
  everyHours?: number; // for interval
  until?: number; // minutes, for interval
  enabled: boolean;
  notificationIds: string[];
}

export type Appearance = 'system' | 'light' | 'dark';

export interface Settings {
  onboarded: boolean;
  name: string;
  goalHours: number;
  wake: number;
  windDown: number;
  workDays: number[]; // 0 = Sunday
  importCalendar: boolean;
  appearance: Appearance;
  haptics: boolean;
  reduceMotion: boolean;
  defaultBlock: number;
  breakLength: number;
  silenceInBlocks: boolean;
  autoStartNext: boolean;
  sound: string;
  volume: number;
  notify: { blockStarts: boolean; beforeBlock: boolean; streakRisk: boolean; dailyReport: boolean; weeklyReport: boolean; startNudge: boolean; blockEnding: boolean };
  notifyStyle: 'lock' | 'badge' | 'banner';
  voice: { on: boolean; style: 'calm' | 'brisk' | 'whisper' };
  integrations: { appleCalendar: boolean; focusSync: boolean };
  sparksSpent: number;
  claimed: string[]; // badge keys whose reward was claimed
  unlocks: string[];
  since: string;
}

/** A focus session that is running right now. */
export interface ActiveFocus {
  itemId?: string;
  title: string;
  projectId?: string;
  startedAt: number; // epoch ms of the current run segment
  elapsedBefore: number; // ms accumulated before the current segment
  planned: number; // minutes
  pausedAt?: number;
  firstStart: number;
}
