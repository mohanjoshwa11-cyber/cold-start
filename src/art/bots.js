// Cold Start v3 — minimal one-colour bots. One silhouette, one colour, one trait; eyes are cut out of the body
// so they always show what is behind (works on light, dark and on gradient tiles). viewBox 160 × 160.
export const COL = { ink: '#161616', white: '#F2F2F2', green: '#34A048', blue: '#4C84EE', pink: '#EF4F86', orange: '#F2800E', amber: '#E99E22', coral: '#F06A55', slate: '#8E9BAA', lime: '#C3D80A' };
const f = v => (+v).toFixed(2);
// closed smooth path through polar samples (Catmull-Rom → cubic)
function polar(cx, cy, rf, n = 96) {
  const pts = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; const r = rf(a); return [cx + r[0] * Math.cos(a), cy + r[1] * Math.sin(a)]; });
  return smooth(pts, true);
}
function smooth(pts, closed) {
  const n = pts.length, P = i => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  let d = 'M ' + f(pts[0][0]) + ' ' + f(pts[0][1]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${f(c1[0])} ${f(c1[1])}, ${f(c2[0])} ${f(c2[1])}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? ' Z' : '');
}
const rrect = (x, y, w, h, r) => `M ${f(x + r)} ${f(y)} H ${f(x + w - r)} A ${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)} V ${f(y + h - r)} A ${r} ${r} 0 0 1 ${f(x + w - r)} ${f(y + h)} H ${f(x + r)} A ${r} ${r} 0 0 1 ${f(x)} ${f(y + h - r)} V ${f(y + r)} A ${r} ${r} 0 0 1 ${f(x + r)} ${f(y)} Z`;
const circle = (cx, cy, r) => `M ${f(cx - r)} ${f(cy)} A ${r} ${r} 0 1 0 ${f(cx + r)} ${f(cy)} A ${r} ${r} 0 1 0 ${f(cx - r)} ${f(cy)} Z`;
const rot = (pts, a, cx, cy) => pts.map(([x, y]) => { const c = Math.cos(a), s = Math.sin(a); return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]; });

// ── silhouettes: { d, eye: [cx, cy, gap, h], trait(color) → extra svg } ──
export const SHAPES = {
  pebble: { name: 'Pebble', d: () => polar(80, 94, a => { const k = 2.6, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); const r = Math.pow(Math.pow(c, k) + Math.pow(s, k), -1 / k); return [56 * r, 50 * r]; }), eye: [80, 92, 32, 26] },
  arch: { name: 'Arch', d: () => `M 30 ${f(92)} A 50 50 0 0 1 130 92 V 132 A 12 12 0 0 1 118 144 H 42 A 12 12 0 0 1 30 132 Z`, eye: [80, 98, 30, 26] },
  capsule: { name: 'Capsule', d: () => rrect(18, 58, 124, 76, 38), eye: [80, 94, 34, 24] },
  flower: { name: 'Flower', d: () => polar(80, 92, a => { const r = 52 + 6 * Math.cos(6 * a); return [r, r]; }, 144), eye: [80, 94, 28, 24] },
  drop: { name: 'Drop', d: () => 'M 94 20 C 86 44, 132 70, 132 104 C 132 130, 108 146, 80 146 C 52 146, 28 130, 28 104 C 28 70, 70 56, 94 20 Z', eye: [80, 108, 30, 24] },
  bean: { name: 'Bean', d: () => polar(80, 96, a => { const dent = 1 - 0.16 * Math.pow(Math.max(0, -Math.sin(a)), 6); return [58, 46 * dent]; }), eye: [80, 100, 32, 24] },
  card: { name: 'Card', d: () => { const p = [[34, 40], [118, 40], [126, 48], [126, 140], [34, 140]]; const P = rot(p, -0.1, 80, 90); return roundPoly(P, [14, 4, 14, 14, 14]); }, eye: [78, 92, 30, 24], tilt: -0.1 },
  spark: { name: 'Spark', d: () => polar(80, 92, a => { const c = Math.abs(Math.cos(2 * a)); const r = 42 + 18 * Math.pow(c, 3); return [r, r]; }, 160), eye: [80, 92, 24, 20] },
};
function roundPoly(pts, rads) {
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], rad = rads[i];
    const v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]], l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const a = [p1[0] + v1[0] / l1 * rad, p1[1] + v1[1] / l1 * rad], b = [p1[0] + v2[0] / l2 * rad, p1[1] + v2[1] / l2 * rad];
    d += (i ? ' L ' : 'M ') + f(a[0]) + ' ' + f(a[1]) + ' Q ' + f(p1[0]) + ' ' + f(p1[1]) + ' ' + f(b[0]) + ' ' + f(b[1]);
  }
  return d + ' Z';
}
// traits: one per bot, same colour, separate shapes that sit on the body
export const TRAITS = {
  antenna: { name: 'Antenna', svg: c => `<path d="M 80 46 L 80 30" stroke="${c}" stroke-width="6" stroke-linecap="round"/><circle cx="80" cy="24" r="7" fill="${c}"/>` },
  leaf: { name: 'Sprout', svg: c => `<path d="M 80 44 C 80 36, 80 30, 82 24 C 90 14, 104 12, 110 14 C 108 24, 98 32, 84 32" fill="${c}"/>` },
  feet: { name: 'Feet', svg: c => `<path d="${rrect(46, 136, 22, 12, 6)} ${rrect(92, 136, 22, 12, 6)}" fill="${c}"/>` },
  petal: { name: 'Falling petal', svg: c => `<ellipse cx="132" cy="40" rx="7" ry="11" transform="rotate(35 132 40)" fill="${c}"/>` },
  curl: { name: 'Flame tip', svg: c => '' },
  ears: { name: 'Ears', svg: c => `<path d="${circle(46, 56, 12)} ${circle(114, 56, 12)}" fill="${c}"/>` },
  fold: { name: 'Folded corner', svg: c => '' },
  orbit: { name: 'Orbit dot', svg: c => `<circle cx="132" cy="44" r="7" fill="${c}"/>` },
};
// the cast: every bot has one silhouette, one colour and one trait
export const CAST = {
  boot: { name: 'Boot', shape: 'pebble', color: 'theme', trait: 'antenna', use: 'Cold Start itself: onboarding, empty states, tips, the splash' },
  sprout: { name: 'Sprout', shape: 'arch', color: 'green', trait: 'leaf', use: 'Project · Thesis, writing, habits that grow' },
  dash: { name: 'Dash', shape: 'capsule', color: 'blue', trait: 'feet', use: 'Project · Arealab website, inbox and admin, sounds' },
  bloom: { name: 'Bloom', shape: 'flower', color: 'pink', trait: 'petal', use: 'Project · Portfolio refresh, people, kudos' },
  ember: { name: 'Ember', shape: 'drop', color: 'orange', trait: 'curl', use: 'Focus, streaks, workouts' },
  bean: { name: 'Bean', shape: 'bean', color: 'amber', trait: 'ears', use: 'Reading, learning' },
  tile: { name: 'Tile', shape: 'card', color: 'coral', trait: 'fold', use: 'Calendar, meetings, the deck' },
  spark: { name: 'Spark', shape: 'spark', color: 'slate', trait: 'orbit', use: 'Rewards, badges, sparks' },
};
// eyes: cut-out holes. Each returns subpaths (evenodd holes inside the body)
function eyes(kind, [cx, cy, gap, h], o = {}) {
  const w = Math.max(10, h * 0.5), L = cx - gap / 2 + (o.dx || 0), R = cx + gap / 2 + (o.dx || 0), y = cy + (o.dy || 0);
  const pill = (x, hh = h, ww = w) => rrect(x - ww / 2, y - hh / 2, ww, hh, ww / 2);
  const arc = (x, up) => { // thick arc band: ∩ (happy) or ∪ (sleep)
    const r = w * 0.95, t = w * 0.55, pts = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI + i / 12 * Math.PI; pts.push([x + r * Math.cos(a), y + (up ? 1 : -1) * r * Math.sin(a) * 0.9 + (up ? 2 : -2)]); }
    const inner = []; for (let i = 12; i >= 0; i--) { const a = Math.PI + i / 12 * Math.PI; inner.push([x + (r - t) * Math.cos(a), y + (up ? 1 : -1) * (r - t) * Math.sin(a) * 0.9 + (up ? 2 : -2)]); }
    const all = pts.concat(inner); return 'M ' + all.map(p => f(p[0]) + ' ' + f(p[1])).join(' L ') + ' Z';
  };
  const line = x => rrect(x - w * 0.8, y - 2.5, w * 1.6, 5, 2.5);
  switch (kind) {
    case 'blink': return line(L) + ' ' + line(R);
    case 'happy': return arc(L, true) + ' ' + arc(R, true);
    case 'sleep': return arc(L, false) + ' ' + arc(R, false);
    case 'focus': return pill(L, h * 0.6) + ' ' + pill(R, h * 0.6);
    case 'wide': return circle(L, y, w * 0.78) + ' ' + circle(R, y, w * 0.78);
    case 'look': return pill(L + 6) + ' ' + pill(R + 6);
    case 'up': return rrect(L - w / 2, y - h / 2 - 5, w, h, w / 2) + ' ' + rrect(R - w / 2, y - h / 2 - 5, w, h, w / 2);
    case 'wink': return pill(L) + ' ' + arc(R, true);
    default: return pill(L) + ' ' + pill(R);
  }
}
// one bot as SVG. o: { color (hex), expr, squash, tilt (deg), size, shadow }
export function bot(key, o = {}) {
  const B = CAST[key] || CAST.boot, S = SHAPES[B.shape], T = TRAITS[o.trait || B.trait] || TRAITS[B.trait];
  const c = o.color || (B.color === 'theme' ? COL.ink : COL[B.color]);
  const size = o.size || 160, sq = o.squash || 0; // squash > 0 flattens, < 0 stretches
  const sx = 1 + sq * 0.5, sy = 1 - sq;
  const tr = `translate(80 146) scale(${f(sx)} ${f(sy)}) rotate(${f(o.tilt || 0)} 0 -56) translate(-80 -146)`;
  let foldSvg = '';
  if (B.trait === 'fold') { const p = rot([[118, 40], [126, 48], [118, 48]], -0.1, 80, 90); foldSvg = `<path d="M ${p.map(q => f(q[0]) + ' ' + f(q[1])).join(' L ')} Z" fill="${c}" opacity="0.5"/>`; }
  const shadow = o.shadow === false ? '' : `<ellipse cx="80" cy="152" rx="${f(40 * (1 + sq * 0.6))}" ry="4" fill="#000000" opacity="${o.shadowA ?? 0.1}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 160 160" fill="none">${shadow}<g transform="${tr}">${T.svg(c)}<path fill-rule="evenodd" clip-rule="evenodd" d="${S.d()} ${eyes(o.expr || 'open', S.eye, o)}" fill="${c}"/>${foldSvg}</g></svg>`;
}
// poses used across the app → [bot, expression, tilt]
export const PO = {
  idle: ['boot', 'open', 0], hello: ['boot', 'wink', -8], deck: ['boot', 'look', 0], focus: ['ember', 'focus', 0], sync: ['dash', 'look', 0], goal: ['boot', 'wide', 0],
  countin: ['ember', 'focus', 0], paused: ['boot', 'blink', 0], rest: ['boot', 'sleep', 0], sleep: ['boot', 'sleep', 6], party: ['boot', 'happy', -6], done: ['sprout', 'happy', 0],
  calendar: ['tile', 'open', 0], stats: ['boot', 'look', 0], streak: ['ember', 'happy', 0], reward: ['spark', 'happy', 0], gift: ['spark', 'wide', 0], habit: ['sprout', 'happy', 0],
  project: ['bloom', 'open', 0], remind: ['boot', 'wide', 0], sound: ['dash', 'happy', 0], connect: ['dash', 'look', 0], settings: ['boot', 'open', 0], search: ['boot', 'look', 0],
  night: ['boot', 'sleep', 0], write: ['sprout', 'focus', 0], capture: ['boot', 'happy', 0], mail: ['dash', 'open', 0], phone: ['bloom', 'look', 0], secure: ['boot', 'focus', 0],
  workout: ['ember', 'focus', 0], read: ['bean', 'open', 0], medal: ['spark', 'happy', 0], love: ['bloom', 'happy', 0],
  thesis: ['sprout', 'open', 0], arealab: ['dash', 'open', 0], portfolio: ['bloom', 'open', 0], meeting: ['tile', 'look', 0],
};
export const POSE_USE = {
  idle: 'Default', hello: 'Onboarding · hello', deck: 'Onboarding · your day is a deck', focus: 'Focus', sync: 'Sign in · sync', goal: 'Daily goal', countin: 'Focus · count-in',
  paused: 'Focus · paused', rest: 'Break', sleep: 'Night', party: 'Session complete', done: 'Done', calendar: 'Calendar', stats: 'Reports', streak: 'Streak', reward: 'Rewards',
  gift: 'Reward unlocked', habit: 'Habits', project: 'Projects', remind: 'Reminders', sound: 'Sounds', connect: 'Integrations', settings: 'Settings', search: 'Empty state',
  night: 'Wind down', write: 'Card · writing', capture: 'Quick add', mail: 'Card · email and admin', phone: 'Card · calls', secure: 'Privacy', workout: 'Card · workout',
  read: 'Card · reading', medal: 'Profile · achievements', love: 'Notifications · kudos', thesis: 'Project · Thesis', arealab: 'Project · Arealab website', portfolio: 'Project · Portfolio refresh', meeting: 'Card · meeting',
};
// MASCOT-compatible entry: boot(pose, { id, blink, over, size, color, squash })
export function boot(pose, o = {}) {
  const [key, expr, tilt] = PO[pose] || PO.idle;
  const e = o.blink ? 'blink' : (o.over && o.over.eyes) ? o.over.eyes : expr;
  return bot(key, { expr: e, tilt: (o.tilt ?? tilt), squash: o.squash || 0, size: o.size, color: o.color, shadow: o.shadow, shadowA: o.shadowA, dx: o.dx, dy: o.dy });
}
export const P = COL;
export const castOf = pose => (PO[pose] || PO.idle)[0];
