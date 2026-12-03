import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';

import { useStore } from '@/data/store';
import type { Reminder } from '@/data/types';

import { supabase } from './supabase';

/**
 * Two-way sync between the on-device store and Supabase.
 * Every card, session, habit, project and reminder is one row; settings is one more.
 * We remember the JSON we last synced for each row: anything that differs is pushed,
 * anything that vanished is pushed as deleted, and rows changed elsewhere are pulled
 * by their server timestamp. When both sides changed the same row, the newer pull wins.
 */

const LIST_KINDS = ['items', 'sessions', 'habits', 'projects', 'reminders'] as const;
type ListKind = (typeof LIST_KINDS)[number];
type Kind = ListKind | 'settings';

interface Row { kind: Kind; id: string; data: unknown; deleted: boolean; updated_at: string }
interface Meta { userId: string; cursor: string | null; synced: Record<string, string> }

const META_KEY = 'cold-start-sync';
const SETTINGS_ID = 'me';

export const useSync = create<{ email?: string; userId?: string; busy: boolean; lastSync?: number; error?: string }>(() => ({ busy: false }));

let meta: Meta | null = null;
let applying = false;
let running: Promise<void> | null = null;
let again = false;

const saveMeta = () => (meta ? AsyncStorage.setItem(META_KEY, JSON.stringify(meta)) : AsyncStorage.removeItem(META_KEY));

/** Reminder notification ids belong to this phone, so they never sync. */
const stripReminder = (r: Reminder) => ({ ...r, notificationIds: [] });

function localRecords() {
  const s = useStore.getState();
  const out = new Map<string, { kind: Kind; id: string; json: string; data: unknown }>();
  for (const kind of LIST_KINDS) {
    for (const x of s[kind] as { id: string }[]) {
      const data = kind === 'reminders' ? stripReminder(x as Reminder) : x;
      out.set(`${kind}:${x.id}`, { kind, id: x.id, json: JSON.stringify(data), data });
    }
  }
  out.set(`settings:${SETTINGS_ID}`, { kind: 'settings', id: SETTINGS_ID, json: JSON.stringify(s.settings), data: s.settings });
  return out;
}

async function pull() {
  if (!supabase || !meta) return;
  const rows: Row[] = [];
  for (;;) {
    let q = supabase.from('records').select('kind,id,data,deleted,updated_at').order('updated_at').limit(1000);
    if (meta.cursor) q = q.gt('updated_at', meta.cursor);
    const { data, error } = await q;
    if (error) throw error;
    rows.push(...(data as Row[]));
    if (!data.length) break;
    meta.cursor = (data[data.length - 1] as Row).updated_at;
    if (data.length < 1000) break;
  }
  if (!rows.length) return;

  const s = useStore.getState();
  const lists = Object.fromEntries(LIST_KINDS.map(k => [k, new Map((s[k] as { id: string }[]).map(x => [x.id, x]))])) as Record<ListKind, Map<string, unknown>>;
  let settings = s.settings;
  for (const r of rows) {
    const key = `${r.kind}:${r.id}`;
    if (r.kind === 'settings') {
      if (!r.deleted && r.data) settings = { ...settings, ...(r.data as object) };
    } else if (r.deleted) {
      lists[r.kind].delete(r.id);
    } else if (r.kind === 'reminders') {
      const mine = lists.reminders.get(r.id) as Reminder | undefined;
      lists.reminders.set(r.id, { ...(r.data as Reminder), notificationIds: mine?.notificationIds ?? [] });
    } else {
      lists[r.kind].set(r.id, r.data);
    }
    if (r.deleted) delete meta.synced[key];
    else meta.synced[key] = JSON.stringify(r.kind === 'reminders' ? stripReminder(r.data as Reminder) : r.data);
  }
  applying = true;
  useStore.setState({
    ...(Object.fromEntries(LIST_KINDS.map(k => [k, [...lists[k].values()]])) as object),
    settings,
  });
  applying = false;
}

async function push() {
  if (!supabase || !meta) return;
  const local = localRecords();
  const up: { kind: Kind; id: string; data: unknown; deleted: boolean }[] = [];
  for (const [key, r] of local) if (meta.synced[key] !== r.json) up.push({ kind: r.kind, id: r.id, data: r.data, deleted: false });
  for (const key of Object.keys(meta.synced)) {
    if (local.has(key)) continue;
    const i = key.indexOf(':');
    up.push({ kind: key.slice(0, i) as Kind, id: key.slice(i + 1), data: null, deleted: true });
  }
  for (let i = 0; i < up.length; i += 500) {
    const batch = up.slice(i, i + 500);
    const { error } = await supabase.from('records').upsert(batch, { onConflict: 'user_id,kind,id' });
    if (error) throw error;
    for (const r of batch) {
      const key = `${r.kind}:${r.id}`;
      if (r.deleted) delete meta.synced[key];
      else meta.synced[key] = local.get(key)!.json;
    }
  }
}

/** Pull, then push. Calls made while a sync runs are folded into one more pass. */
export function syncNow(): Promise<void> {
  if (!supabase || !meta) return Promise.resolve();
  if (running) { again = true; return running; }
  useSync.setState({ busy: true });
  running = (async () => {
    try {
      do {
        again = false;
        await pull();
        await push();
        await saveMeta();
      } while (again);
      useSync.setState({ lastSync: Date.now(), error: undefined });
    } catch (e) {
      useSync.setState({ error: e instanceof Error ? e.message : String(e) });
    } finally {
      running = null;
      useSync.setState({ busy: false });
    }
  })();
  return running;
}

async function attach(userId: string, email?: string) {
  const raw = await AsyncStorage.getItem(META_KEY);
  const saved = raw ? (JSON.parse(raw) as Meta) : null;
  meta = saved && saved.userId === userId ? saved : { userId, cursor: null, synced: {} };
  useSync.setState({ userId, email });
  await syncNow();
}

function detach() {
  meta = null;
  useSync.setState({ userId: undefined, email: undefined, lastSync: undefined, error: undefined });
}

let started = false;
/** Call once at launch. Keeps the store and Supabase in step while the app is open. */
export function startSync() {
  if (!supabase || started) return;
  started = true;

  supabase.auth.onAuthStateChange((event, session) => {
    if (session?.user && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN')) attach(session.user.id, session.user.email);
    if (event === 'SIGNED_OUT') { detach(); AsyncStorage.removeItem(META_KEY); }
  });

  let t: ReturnType<typeof setTimeout> | undefined;
  useStore.subscribe((s, prev) => {
    if (applying || !meta) return;
    if (s.items === prev.items && s.sessions === prev.sessions && s.habits === prev.habits && s.projects === prev.projects && s.reminders === prev.reminders && s.settings === prev.settings) return;
    clearTimeout(t);
    t = setTimeout(syncNow, 1500);
  });

  AppState.addEventListener('change', st => {
    if (st === 'active') { supabase!.auth.startAutoRefresh(); syncNow(); } else supabase!.auth.stopAutoRefresh();
  });
  setInterval(() => { if (AppState.currentState === 'active') syncNow(); }, 60_000);
}

/** Creates the account (already confirmed, no email needed), then signs in. */
export async function signUp(email: string, password: string) {
  if (!supabase) throw new Error('Sync is not set up');
  const { data, error } = await supabase.functions.invoke('signup', { body: { email, password } });
  if (error) {
    let msg = error.message;
    try { msg = (await (error as { context?: Response }).context?.json())?.error ?? msg; } catch {}
    throw new Error(msg);
  }
  if (!data?.ok) throw new Error('Couldn’t create the account');
  await signIn(email, password);
}

export async function signIn(email: string, password: string) {
  if (!supabase) throw new Error('Sync is not set up');
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(/invalid/i.test(error.message) ? 'Wrong email or password.' : error.message);
}

/** Makes a new personal key for Apple Shortcuts (replaces the old one) and returns it. */
export async function newShortcutsKey(): Promise<string> {
  if (!supabase) throw new Error('Sync is not set up');
  const { data, error } = await supabase.rpc('new_inbox_key');
  if (error) throw error;
  return data as string;
}

export const QUICK_ADD_URL = 'https://ayyldqjsaotqvpvmsakz.supabase.co/functions/v1/quick-add';

export async function signOut() {
  await supabase?.auth.signOut();
}
