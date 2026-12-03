// Cold Start design tokens, ported 1:1 from the final Figma kit (plugin-src/60-k-core.js).
// Primitives hold raw values; semantic tokens alias a primitive per theme: [dark, light].

type Prim = [string, number?];

export const PRIM: Record<string, Prim> = {
  'grey/0': ['#FFFFFF'], 'grey/25': ['#F9F9F9'], 'grey/50': ['#F3F3F3'], 'grey/100': ['#EBEBEB'], 'grey/150': ['#E2E2E2'], 'grey/200': ['#D7D7D7'], 'grey/300': ['#C4C4C4'],
  'grey/400': ['#A3A3A3'], 'grey/500': ['#8A8A8A'], 'grey/600': ['#6B6B6B'], 'grey/700': ['#4A4A4C'], 'grey/800': ['#2C2C2E'], 'grey/850': ['#222224'], 'grey/900': ['#1A1A1C'],
  'grey/925': ['#141415'], 'grey/950': ['#0E0E0F'], 'ink/900': ['#161616'], 'snow/50': ['#F4F4F4'],
  'green/100': ['#E2EFDA'], 'green/200': ['#C6E2B9'], 'green/300': ['#9AC877'], 'green/400': ['#5DB85F'], 'green/500': ['#44AA44'], 'green/600': ['#2B8930'], 'green/800': ['#2C6531'], 'green/900': ['#1C3420'], 'green/olive': ['#D0BE7A'],
  'orange/300': ['#F5C08A'], 'orange/400': ['#F2A23A'], 'orange/500': ['#F28208'], 'orange/600': ['#DC6A00'], 'orange/900': ['#3A2414'], 'cool/300': ['#C0C8CB'], 'cool/400': ['#A9B6BE'],
  'pink/200': ['#F7D3D9'], 'pink/300': ['#F2B9C0'], 'pink/400': ['#F37696'], 'pink/500': ['#F05283'], 'pink/600': ['#D63A6C'], 'pink/900': ['#3A1726'],
  'blue/200': ['#D6E2F2'], 'blue/300': ['#A9C3EC'], 'blue/400': ['#7FA8E8'], 'blue/500': ['#4C84EE'], 'blue/900': ['#16223A'],
  'lime/400': ['#D5EA0B'], 'lime/600': ['#9DAD00'],
  'white/a06': ['#FFFFFF', 0.06], 'white/a08': ['#FFFFFF', 0.08], 'white/a12': ['#FFFFFF', 0.12], 'white/a16': ['#FFFFFF', 0.16], 'white/a40': ['#FFFFFF', 0.4], 'white/a60': ['#FFFFFF', 0.6], 'white/a72': ['#FFFFFF', 0.72],
  'ink/a04': ['#161616', 0.04], 'ink/a06': ['#161616', 0.06], 'ink/a08': ['#161616', 0.08], 'ink/a12': ['#161616', 0.12], 'ink/a16': ['#161616', 0.16], 'ink/a32': ['#161616', 0.32], 'ink/a40': ['#161616', 0.4],
  'black/a56': ['#000000', 0.56],
};

export const SEM = {
  'bg/base': ['grey/950', 'grey/150'], 'bg/elevated': ['grey/925', 'grey/100'],
  'surface/raised': ['grey/850', 'grey/0'], 'surface/pressed': ['grey/800', 'grey/200'], 'surface/glass': ['white/a08', 'white/a60'],
  'card/fill': ['grey/900', 'grey/50'], 'card/peek': ['grey/800', 'grey/200'], 'card/stroke': ['white/a06', 'white/a72'],
  'line/subtle': ['white/a08', 'ink/a06'], 'line/strong': ['white/a16', 'ink/a12'], 'line/tick': ['white/a12', 'ink/a12'],
  'text/primary': ['snow/50', 'ink/900'], 'text/secondary': ['grey/400', 'grey/600'], 'text/tertiary': ['grey/600', 'grey/500'], 'text/inverse': ['ink/900', 'snow/50'],
  'text/on-tile': ['grey/0', 'grey/0'], 'text/on-tile-2': ['white/a72', 'white/a72'],
  'accent/500': ['snow/50', 'ink/900'], 'accent/soft': ['white/a08', 'ink/a06'], 'accent/text': ['grey/400', 'grey/600'], 'accent/on': ['ink/900', 'snow/50'], 'accent/lime': ['lime/400', 'lime/400'], 'tick/on': ['snow/50', 'ink/900'],
  'grad/cold': ['cool/400', 'cool/300'], 'grad/mid': ['orange/400', 'orange/400'], 'grad/warm': ['orange/500', 'orange/500'],
  'tile/green/core': ['green/600', 'green/600'], 'tile/green/mid': ['green/400', 'green/400'], 'tile/green/edge': ['green/900', 'green/olive'],
  'tile/orange/core': ['orange/500', 'orange/500'], 'tile/orange/mid': ['orange/400', 'orange/400'], 'tile/orange/edge': ['orange/900', 'cool/300'],
  'tile/pink/core': ['pink/500', 'pink/500'], 'tile/pink/mid': ['pink/400', 'pink/400'], 'tile/pink/edge': ['pink/900', 'pink/300'],
  'tile/blue/core': ['blue/500', 'blue/500'], 'tile/blue/mid': ['blue/400', 'blue/400'], 'tile/blue/edge': ['blue/900', 'blue/200'],
  'cta/fill': ['snow/50', 'ink/900'], 'cta/on': ['ink/900', 'snow/50'],
  'state/done': ['white/a40', 'ink/a32'], 'state/scrim': ['black/a56', 'ink/a40'], 'state/success': ['green/400', 'green/600'], 'state/reward': ['orange/400', 'orange/500'],
  'heat/0': ['white/a06', 'ink/a06'], 'heat/1': ['green/900', 'green/200'], 'heat/2': ['green/800', 'green/300'], 'heat/3': ['green/500', 'green/400'], 'heat/4': ['green/300', 'green/600'],
} as const satisfies Record<string, readonly [string, string]>;

export type Token = keyof typeof SEM;
export type Scheme = 'dark' | 'light';
export type Palette = Record<Token, string>;

function rgba(hex: string, a = 1) {
  if (a >= 1) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

function build(i: 0 | 1): Palette {
  const out = {} as Palette;
  for (const k of Object.keys(SEM) as Token[]) {
    const [hex, a] = PRIM[SEM[k][i]];
    out[k] = rgba(hex, a);
  }
  return out;
}

export const PALETTES: Record<Scheme, Palette> = { dark: build(0), light: build(1) };

// Type scale: [size, line height, weight, tracking %, uppercase]
export const TYPE = {
  'Display/Hero': [128, 120, 400, -5], 'Display/Timer': [104, 104, 300, -5], 'Display/XL': [64, 64, 400, -4], 'Display/L': [48, 52, 500, -4],
  'Heading/H1': [36, 40, 500, -3], 'Heading/H2': [28, 32, 500, -2], 'Heading/H3': [22, 28, 500, -1],
  'Title/M': [18, 24, 500, -1], 'Body/L': [16, 24, 400, -0.5], 'Body/M': [14, 20, 400, 0], 'Body/S': [12, 16, 400, 0],
  'Label/M': [14, 20, 500, 0], 'Label/S': [12, 16, 500, 0], Overline: [10, 12, 700, 12, true],
  'Numeric/L': [40, 40, 400, -3], 'Numeric/M': [24, 28, 500, -2], 'Numeric/S': [14, 16, 500, 0],
} as const satisfies Record<string, readonly [number, number, number, number, boolean?]>;
export type TypeStyle = keyof typeof TYPE;

// Radius remap from the kit: soft, continuous corners
export const radius = (r: number) => (r >= 999 ? 999 : r <= 8 ? r : r <= 14 ? 16 : r <= 18 ? 20 : r <= 22 ? 24 : r <= 24 ? 28 : r <= 28 ? 32 : r <= 36 ? 36 : r);

export const MOTION = {
  instant: 100, quick: 200, base: 400, slow: 700, breathIn: 4000, breathOut: 6000, liquid: 4800, orbit: 6000,
  spring: { mass: 1, stiffness: 300, damping: 30 },
};

export type TileFam = 'green' | 'orange' | 'pink' | 'blue';
// where each tile's hot core sits (0–1 of width, height)
export const TILE_AT: Record<TileFam, [number, number]> = { green: [0.3, 0.78], orange: [0.62, 0.62], pink: [0.5, 0.56], blue: [0.42, 0.6] };

export const FONT: Record<number, string> = {
  300: 'Geist_300Light', 400: 'Geist_400Regular', 500: 'Geist_500Medium', 600: 'Geist_600SemiBold', 700: 'Geist_700Bold',
};
