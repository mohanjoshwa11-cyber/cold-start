// Badge art: foil medallions and gems, pure SVG gradients, 120 × 120. Numerals are added in Figma as live text.
const FOIL = { // v3: the reference palette — vivid radial tiles, soft edges
  peach: ['#FFE3C4', '#F2A23A', '#F28208', '#FFD2A3'], lilac: ['#FBD6DF', '#F37696', '#F05283', '#F8C2CF'],
  aurora: ['#E4F0DA', '#9AC877', '#2B8930', '#D0BE7A'], gold: ['#FFF4C2', '#F2C33A', '#E99E22', '#FFE39A'], cold: ['#E3ECFA', '#7FA8E8', '#4C84EE', '#C6D8F4'],
  glass: ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'],
};
const poly = (cx, cy, r, n, rot = -90) => Array.from({ length: n }, (_, i) => { const a = (rot + i * 360 / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const rounded = (pts, rad) => { // polygon with rounded corners
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const v1 = [p0[0] - p1[0], p0[1] - p1[1]], v2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const l1 = Math.hypot(...v1), l2 = Math.hypot(...v2);
    const a = [p1[0] + v1[0] / l1 * rad, p1[1] + v1[1] / l1 * rad], b = [p1[0] + v2[0] / l2 * rad, p1[1] + v2[1] / l2 * rad];
    d += (i ? ' L ' : 'M ') + a.map(x => x.toFixed(2)).join(' ') + ' Q ' + p1.map(x => x.toFixed(2)).join(' ') + ' ' + b.map(x => x.toFixed(2)).join(' ');
  }
  return d + ' Z';
};
const SHAPE = {
  hex: (s) => rounded(poly(60, 60, 50 * s, 6), 10 * s),
  shield: (s) => { const k = v => 60 + (v - 60) * s; return `M ${k(60)} ${k(10)} C ${k(78)} ${k(18)}, ${k(94)} ${k(20)}, ${k(104)} ${k(20)} C ${k(106)} ${k(64)}, ${k(92)} ${k(94)}, ${k(60)} ${k(112)} C ${k(28)} ${k(94)}, ${k(14)} ${k(64)}, ${k(16)} ${k(20)} C ${k(26)} ${k(20)}, ${k(42)} ${k(18)}, ${k(60)} ${k(10)} Z`; },
  rosette: (s) => { const n = 16, R = 52 * s, r = 46 * s; let d = ''; for (let i = 0; i < n; i++) { const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 0.5) / n) * 2 * Math.PI - Math.PI / 2, a2 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2; const p = a => [60 + r * Math.cos(a), 60 + r * Math.sin(a)], q = a => [60 + R * Math.cos(a), 60 + R * Math.sin(a)]; const [x0, y0] = p(a0), [cx, cy] = q(a1), [x2, y2] = p(a2); d += (i ? '' : `M ${x0.toFixed(2)} ${y0.toFixed(2)}`) + ` Q ${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`; } return d + ' Z'; },
  circle: (s) => `M 60 ${60 - 50 * s} A ${50 * s} ${50 * s} 0 1 1 59.99 ${60 - 50 * s} Z`,
  drop: (s) => { const k = v => 60 + (v - 60) * s; return `M ${k(60)} ${k(8)} C ${k(78)} ${k(30)}, ${k(104)} ${k(52)}, ${k(104)} ${k(74)} C ${k(104)} ${k(98)}, ${k(84)} ${k(112)}, ${k(60)} ${k(112)} C ${k(36)} ${k(112)}, ${k(16)} ${k(98)}, ${k(16)} ${k(74)} C ${k(16)} ${k(52)}, ${k(42)} ${k(30)}, ${k(60)} ${k(8)} Z`; },
  gem: (s) => rounded(poly(60, 62, 52 * s, 8, -90 + 22.5), 8 * s),
};
export const BADGES = {
  'streak7': { shape: 'hex', foil: 'peach', relief: 'flame', label: '7 days' },
  'streak30': { shape: 'shield', foil: 'lilac', relief: 'flame', label: '30 days' },
  'streak100': { shape: 'rosette', foil: 'aurora', relief: 'boot', ribbon: true, label: '100 days' },
  'early': { shape: 'circle', foil: 'gold', relief: 'sun', label: 'Early bird' },
  'deep': { shape: 'drop', foil: 'cold', relief: 'wave', label: 'Deep diver' },
  'focus50': { shape: 'gem', foil: 'lilac', relief: 'bolt', label: 'Flow state' },
  'streak120': { shape: 'hex', foil: 'glass', relief: 'lock', locked: true, label: '120 days' },
};
export function badgeSvg(key, size = 120, o = {}) {
  const B = BADGES[key], F = FOIL[B.foil], GC = o.light ? '#16152A' : '#FFFFFF', k = 'g' + key + (o.id || '') + '_', L = B.locked;
  const st = (id, x1, y1, x2, y2, stops) => `<linearGradient id="${k}${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="objectBoundingBox">${stops.map(([of, c, a]) => `<stop offset="${of}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
  const defs = [
    st('foil', 0.1, 0, 0.9, 1, [[0, F[0]], [0.35, F[1]], [0.7, F[2]], [1, F[3]]]),
    st('inner', 0.9, 0, 0.1, 1, [[0, F[0]], [0.5, F[1]], [1, F[2]]]),
    st('rim', 0, 0, 1, 1, [[0, '#FFFFFF', 0.9], [0.5, '#FFFFFF', 0.1], [1, '#FFFFFF', 0.6]]),
    st('glass', 0.2, 0, 0.8, 1, [[0, GC, o.light ? 0.10 : 0.22], [1, GC, o.light ? 0.03 : 0.06]]),
    st('ribbon', 0, 0, 1, 0, [[0, '#F05283'], [0.5, '#F37696'], [1, '#F2A23A']]),
    `<radialGradient id="${k}glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${F[1]}" stop-opacity="0.55"/><stop offset="1" stop-color="${F[1]}" stop-opacity="0"/></radialGradient>`,
  ].join('');
  const sh = SHAPE[B.shape];
  const out = [];
  if (!L) out.push(`<circle id="Glow" cx="60" cy="62" r="58" fill="url(#${k}glow)"/>`);
  if (B.ribbon) out.push(`<path id="Ribbon-L" d="M40 92 L30 118 L42 112 L48 120 L56 96 Z" fill="url(#${k}ribbon)"/><path id="Ribbon-R" d="M80 92 L90 118 L78 112 L72 120 L64 96 Z" fill="url(#${k}ribbon)"/>`);
  if (L) {
    out.push(`<path id="Body" d="${sh(1)}" fill="url(#${k}glass)"/>`);
    out.push(`<path id="Edge" d="${sh(1)}" stroke="${GC}" stroke-opacity="${o.light ? 0.18 : 0.28}" stroke-width="1.5" fill="none"/>`);
    out.push(`<path id="Inner" d="${sh(0.8)}" stroke="${GC}" stroke-opacity="0.14" stroke-width="1.5" stroke-dasharray="3 5" fill="none"/>`);
  } else {
    out.push(`<path id="Body" d="${sh(1)}" fill="url(#${k}foil)"/>`);
    out.push(`<path id="Bevel" d="${sh(0.84)}" fill="url(#${k}inner)"/>`);
    out.push(`<path id="Rim" d="${sh(0.84)}" stroke="url(#${k}rim)" stroke-width="2" fill="none"/>`);
    // facets: light from the top left
    out.push(`<path id="Facet" d="M30 30 L60 ${B.shape === 'shield' ? 20 : 16} L60 60 Z" fill="#FFFFFF" fill-opacity="0.18"/>`);
    out.push(`<ellipse id="Gloss" cx="44" cy="34" rx="16" ry="6" transform="rotate(-30 44 34)" fill="#FFFFFF" fill-opacity="0.55"/>`);
  }
  out.push(`<g id="Relief">${RELIEF[B.relief](k, F, GC)}</g>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none"><defs>${defs}</defs>${out.join('')}</svg>`;
}
const RELIEF = {
  flame: (k, F) => `<path d="M60 20 C 66 28, 72 33, 71 42 C 70 48, 66 51, 60 51 C 54 51, 50 48, 49 43 C 48 38, 51 34, 54 31 C 54 35, 56 38, 58 38 C 57 31, 58 25, 60 20 Z" fill="#FFFFFF" fill-opacity="0.9"/>`,
  boot: (k) => `<g transform="translate(0 -6)"><path d="M60 40 L60 33" stroke="#FFFFFF" stroke-opacity="0.95" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="31" r="3.5" fill="#FFFFFF" fill-opacity="0.95"/><path fill-rule="evenodd" d="M60 40 C78 40 84 46 84 58 C84 70 77 76 60 76 C43 76 36 70 36 58 C36 46 42 40 60 40 Z M51 52 a3 3 0 0 1 6 0 v8 a3 3 0 0 1 -6 0 Z M63 52 a3 3 0 0 1 6 0 v8 a3 3 0 0 1 -6 0 Z" fill="#FFFFFF" fill-opacity="0.95"/></g>`,
  sun: (k) => `<circle cx="60" cy="64" r="14" fill="#FFFFFF" fill-opacity="0.9"/>${Array.from({ length: 8 }, (_, i) => { const a = (-180 + i * 25.7) * Math.PI / 180; return `<path d="M${(60 + 20 * Math.cos(a)).toFixed(1)} ${(64 + 20 * Math.sin(a)).toFixed(1)} L ${(60 + 28 * Math.cos(a)).toFixed(1)} ${(64 + 28 * Math.sin(a)).toFixed(1)}" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="3.5" stroke-linecap="round"/>`; }).join('')}<rect x="30" y="66" width="60" height="22" fill="url(#${k}inner)"/><path d="M32 66 H 88" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="3" stroke-linecap="round"/>`,
  wave: (k) => `<path d="M34 66 C 42 58, 50 58, 58 66 S 74 74, 86 64" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M38 80 C 46 72, 54 72, 62 80 S 76 86, 84 78" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  bolt: (k) => `<path d="M64 30 L 44 64 H 58 L 54 90 L 76 54 H 62 Z" fill="#FFFFFF" fill-opacity="0.9" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="2" stroke-linejoin="round"/>`,
  lock: (k, F, GC) => `<rect x="44" y="56" width="32" height="26" rx="8" fill="${GC}" fill-opacity="0.4"/><path d="M50 56 V 50 a10 10 0 0 1 20 0 V 56" stroke="${GC}" stroke-opacity="0.4" stroke-width="4" fill="none"/><circle cx="60" cy="68" r="3" fill="${GC}" fill-opacity="0.7"/>`,
};
export function badgeShapeSvg(key, size = 120) { const B = BADGES[key]; return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 120 120" fill="none"><path d="${SHAPE[B.shape](1)}" fill="#000000"/></svg>`; }
