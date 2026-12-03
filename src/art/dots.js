// Dot-matrix numerals, like the reference's "103 mg/dl": each glyph is a thin rounded stroke drawn as evenly spaced dots.
// Glyph box 6 × 10 units. Segments: ['L', x1, y1, x2, y2] or ['A', cx, cy, rx, ry, a0, a1] (degrees, y down, 0° = right).
const G = {
  '0': [['A', 3, 5, 3, 5, 0, 360]],
  '1': [['L', 1.2, 1.9, 3.4, 0], ['L', 3.4, 0, 3.4, 10]],
  '2': [['A', 3, 3, 3, 3, 180, 400], ['L', 5.3, 4.93, 0, 10], ['L', 0, 10, 6, 10]],
  '3': [['A', 3, 2.6, 2.8, 2.6, 200, 450], ['A', 3, 7.4, 3, 2.6, 270, 520]],
  '4': [['L', 4.6, 10, 4.6, 0], ['L', 4.6, 0, 0, 7], ['L', 0, 7, 6, 7]],
  '5': [['L', 5.6, 0, 0.9, 0], ['L', 0.9, 0, 0.5, 4.5], ['A', 3, 6.8, 3, 3.2, 230, 520]],
  '6': [['A', 3, 6.9, 3, 3.1, 0, 360], ['A', 7.5, 7.0, 7.5, 7.2, 180, 246]],
  '7': [['L', 0, 0, 6, 0], ['L', 6, 0, 2, 10]],
  '8': [['A', 3, 2.5, 2.6, 2.5, 0, 360], ['A', 3, 7.4, 3, 2.6, 0, 360]],
  '9': [['A', 3, 3.1, 3, 3.1, 0, 360], ['A', -1.5, 3.0, 7.5, 7.2, 0, 66]],
  ':': [['P', 1, 3], ['P', 1, 7.4]], '.': [['P', 1, 10]], ' ': [], '+': [['L', 0.5, 5, 5.5, 5], ['L', 3, 2.5, 3, 7.5]], '-': [['L', 0.6, 5.4, 5.4, 5.4]],
};
const W = { ':': 2, '.': 2, ' ': 3, '1': 5 };
const f = v => (+v).toFixed(2);
function sample(seg, step) {
  if (seg[0] === 'P') return [[seg[1], seg[2]]];
  if (seg[0] === 'L') { const [, x1, y1, x2, y2] = seg, L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / step)); return Array.from({ length: n + 1 }, (_, i) => [x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n]); }
  const [, cx, cy, rx, ry, a0, a1] = seg, full = Math.abs(a1 - a0) >= 360, N = 200; let L = 0, prev = null; const pts = [];
  for (let i = 0; i <= N; i++) { const a = (a0 + (a1 - a0) * i / N) * Math.PI / 180, p = [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; if (prev) L += Math.hypot(p[0] - prev[0], p[1] - prev[1]); pts.push([p, L]); prev = p; }
  const n = Math.max(1, Math.round(L / step)), out = [];
  for (let k = 0; k < (full ? n : n + 1); k++) { const target = L * k / n; let j = 0; while (j < pts.length - 1 && pts[j][1] < target) j++; out.push(pts[j][0]); }
  return out;
}
// returns { d, w, h } — one compound path of circles, height h px
export function dotPath(str, h, o = {}) {
  const u = h / 10.8, big = h >= 48, step = o.step || (big ? 0.86 : 1.0), r = (o.dot || (big ? 0.3 : 0.38)) * u, gap = (o.gap ?? 2.2) * u, pad = r + 0.2;
  let x = pad, d = '', placed = [];
  for (const ch of String(str)) {
    const segs = G[ch]; if (!segs) { x += 3 * u; continue; }
    const ws = (W[ch] ?? 6) * u;
    for (const s of segs) for (const [px, py] of sample(s, step)) {
      const X = x + (ch === '1' ? px - 0.6 : px) * u, Y = pad + py * u;
      if (placed.some(([qx, qy]) => Math.hypot(qx - X, qy - Y) < r * 1.6)) continue; // no doubled dots where strokes meet
      placed.push([X, Y]); d += `M ${f(X - r)} ${f(Y)} a ${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0 a ${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0 Z `;
    }
    x += ws + gap;
  }
  const w = Math.ceil((x - gap + pad) / 2) * 2, H = Math.ceil((10 * u + 2 * pad) / 2) * 2;
  return { d: d.trim(), w, h: H };
}
export function dotSvg(str, h, color = '#161616', o) { const p = dotPath(str, h, o); return `<svg xmlns="http://www.w3.org/2000/svg" width="${p.w}" height="${p.h}" viewBox="0 0 ${p.w} ${p.h}" fill="none"><path d="${p.d}" fill="${color}"/></svg>`; }
