// Cold Start widget for Scriptable (free on the App Store).
// Shows what's on now or next, blocks left today, focus time against your goal, and your streak.
// First run: open it inside Scriptable and sign in with your Cold Start sync account.
// Then add a Scriptable widget to your Home Screen or Lock Screen and pick this script.
// Lock Screen: the rectangular size shows now/next, the round one your streak, the inline one the next block.
// icon-color: orange; icon-glyph: bolt;

const URL_ = 'https://ayyldqjsaotqvpvmsakz.supabase.co';
const KEY = 'sb_publishable_nCzca-fk1Y1c2VzKohvI-A_K6q_BrPk';
const TOKEN = 'coldstart.refresh';

const pad = n => String(n).padStart(2, '0');
const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hm = m => { const h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am'; return `${((h + 11) % 12) + 1}:${pad(mm)}${ap}`; };
const dur = m => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`);

async function post(path, body) {
  const r = new Request(URL_ + path);
  r.method = 'POST';
  r.headers = { apikey: KEY, 'Content-Type': 'application/json' };
  r.body = JSON.stringify(body);
  const j = await r.loadJSON();
  return { status: r.response.statusCode, j };
}

async function signInInteractive() {
  const a = new Alert();
  a.title = 'Sign in to Cold Start';
  a.message = 'Use the email and password from Settings › Sync and backup in the app.';
  a.addTextField('Email');
  a.addSecureTextField('Password');
  a.addAction('Sign in');
  a.addCancelAction('Cancel');
  if ((await a.present()) === -1) return null;
  const { status, j } = await post('/auth/v1/token?grant_type=password', { email: a.textFieldValue(0).trim(), password: a.textFieldValue(1) });
  if (status !== 200) { const e = new Alert(); e.title = 'Couldn’t sign in'; e.message = j.error_description || j.msg || 'Wrong email or password.'; e.addAction('OK'); await e.present(); return null; }
  Keychain.set(TOKEN, j.refresh_token);
  return j.access_token;
}

async function accessToken() {
  if (Keychain.contains(TOKEN)) {
    const { status, j } = await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: Keychain.get(TOKEN) });
    if (status === 200) { Keychain.set(TOKEN, j.refresh_token); return j.access_token; }
  }
  return config.runsInApp ? signInInteractive() : null;
}

async function rows(token, query) {
  const r = new Request(`${URL_}/rest/v1/records?select=kind,data&deleted=eq.false&${query}`);
  r.headers = { apikey: KEY, Authorization: `Bearer ${token}` };
  return r.loadJSON();
}

async function load() {
  const token = await accessToken();
  if (!token) return null;
  const now = new Date();
  const today = dayKey(now);
  const since = new Date(now.getTime() - 400 * 864e5).toISOString();
  const [items, sessions, settings] = await Promise.all([
    rows(token, `kind=eq.items&data->>date=eq.${today}`),
    rows(token, `kind=eq.sessions&data->>kind=eq.focus&data->>start=gte.${encodeURIComponent(since)}`),
    rows(token, 'kind=eq.settings'),
  ]);
  const goal = (settings[0]?.data?.goalHours ?? 4) * 60;
  const mins = now.getHours() * 60 + now.getMinutes();

  const deck = items.map(r => r.data).filter(i => i.start != null).sort((a, b) => a.start - b.start);
  const open = deck.filter(i => !i.done);
  const live = open.find(i => i.start <= mins && i.start + i.duration > mins);
  const next = open.find(i => i.start > mins);

  const days = new Set();
  let todayMin = 0;
  for (const { data: s } of sessions) {
    const d = new Date(s.start);
    days.add(dayKey(d));
    if (dayKey(d) === today) todayMin += s.minutes || 0;
  }
  let streak = 0;
  const d = new Date(now);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }

  return { live, next, left: open.length, todayMin, goal, streak };
}

function buildLock(s, family) {
  const w = new ListWidget();
  w.url = 'exp://u.expo.dev/927c4e71-b0aa-4f61-9da8-899770d2b22e?runtime-version=exposdk:58.0.0&channel-name=main';
  w.refreshAfterDate = new Date(Date.now() + 10 * 60 * 1000);
  const it = s && (s.live || s.next);
  const when = !s ? '' : s.live ? `Now · until ${hm(s.live.start + s.live.duration)}` : s.next ? `Next · ${hm(s.next.start)}` : 'All clear';
  if (family === 'accessoryInline') {
    w.addText(!s ? 'Cold Start · sign in' : it ? `${s.live ? 'Now' : hm(it.start)} ${it.title}` : `🔥 ${s.streak} · all clear`);
    return w;
  }
  if (family === 'accessoryCircular') {
    w.addAccessoryWidgetBackground = true;
    const f = w.addText('🔥'); f.font = Font.systemFont(12); f.centerAlignText();
    const n = w.addText(s ? String(s.streak) : '–'); n.font = Font.boldRoundedSystemFont(20); n.centerAlignText();
    return w;
  }
  const a = w.addText(s ? when.toUpperCase() : 'COLD START'); a.font = Font.semiboldSystemFont(10); a.textOpacity = 0.7;
  const t = w.addText(!s ? 'Open in Scriptable to sign in' : it ? it.title : s.left ? `${s.left} untimed left` : 'Nothing left today');
  t.font = Font.boldSystemFont(14); t.lineLimit = 1; t.minimumScaleFactor = 0.7;
  if (s) { const b = w.addText(`🔥 ${s.streak} · ${dur(s.todayMin)} of ${dur(s.goal)}`); b.font = Font.mediumSystemFont(11); b.textOpacity = 0.8; }
  return w;
}

function build(s) {
  const fam = config.widgetFamily || '';
  if (fam.startsWith('accessory')) return buildLock(s, fam);
  const w = new ListWidget();
  const g = new LinearGradient();
  g.colors = [new Color('#F7A440'), new Color('#F28208'), new Color('#D96A00')];
  g.locations = [0, 0.55, 1];
  g.startPoint = new Point(0, 0);
  g.endPoint = new Point(1, 1);
  w.backgroundGradient = g;
  w.setPadding(14, 16, 14, 16);
  w.url = 'exp://u.expo.dev/927c4e71-b0aa-4f61-9da8-899770d2b22e?runtime-version=exposdk:58.0.0&channel-name=main';
  const white = Color.white();
  const soft = new Color('#FFFFFF', 0.75);
  const small = config.widgetFamily === 'small';

  const top = w.addStack();
  top.centerAlignContent();
  const brand = top.addText('COLD START');
  brand.font = Font.semiboldSystemFont(10); brand.textColor = soft;
  top.addSpacer();
  if (s) { const st = top.addText(`🔥 ${s.streak}`); st.font = Font.semiboldSystemFont(12); st.textColor = white; }
  w.addSpacer();

  if (!s) {
    const t = w.addText('Open this script in Scriptable once to sign in.');
    t.font = Font.mediumSystemFont(13); t.textColor = white;
    return w;
  }

  const it = s.live || s.next;
  const label = w.addText(s.live ? `NOW · until ${hm(s.live.start + s.live.duration)}` : s.next ? `NEXT · ${hm(s.next.start)}` : 'ALL CLEAR');
  label.font = Font.semiboldSystemFont(10); label.textColor = soft;
  w.addSpacer(2);
  const title = w.addText(it ? it.title : s.left ? `${s.left} untimed left` : 'Nothing left today');
  title.font = Font.boldSystemFont(small ? 15 : 18); title.textColor = white; title.lineLimit = 2; title.minimumScaleFactor = 0.8;
  w.addSpacer(6);

  const frac = Math.min(1, s.todayMin / Math.max(1, s.goal));
  const barW = small ? 110 : 280, barH = 5;
  const ctx = new DrawContext();
  ctx.size = new Size(barW, barH); ctx.opaque = false; ctx.respectScreenScale = true;
  ctx.setFillColor(new Color('#FFFFFF', 0.3));
  const bg = new Path(); bg.addRoundedRect(new Rect(0, 0, barW, barH), 2.5, 2.5); ctx.addPath(bg); ctx.fillPath();
  if (frac > 0) { ctx.setFillColor(white); const fg = new Path(); fg.addRoundedRect(new Rect(0, 0, Math.max(barH, barW * frac), barH), 2.5, 2.5); ctx.addPath(fg); ctx.fillPath(); }
  const img = w.addImage(ctx.getImage()); img.imageSize = new Size(barW, barH);
  w.addSpacer(4);
  const foot = w.addText(`${dur(s.todayMin)} of ${dur(s.goal)} · ${s.left} left`);
  foot.font = Font.mediumSystemFont(11); foot.textColor = soft;

  w.refreshAfterDate = new Date(Date.now() + 10 * 60 * 1000);
  return w;
}

let state = null;
try { state = await load(); } catch (e) { console.error(e); }
const widget = build(state);
if (config.runsInWidget) Script.setWidget(widget);
else await widget.presentMedium();
Script.complete();
