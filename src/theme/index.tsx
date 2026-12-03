import { useColorScheme } from 'react-native';

import { useStore } from '@/data/store';

import { PALETTES, type Palette, type Scheme, type Token } from './tokens';

export * from './tokens';

export function useScheme(): Scheme {
  const sys = useColorScheme();
  const pref = useStore(s => s.settings.appearance);
  if (pref === 'light' || pref === 'dark') return pref;
  return sys === 'light' ? 'light' : 'dark';
}

export function useTheme() {
  const scheme = useScheme();
  const c: Palette = PALETTES[scheme];
  const dark = scheme === 'dark';
  /** a colour from a token or a raw hex */
  const col = (t: Token | string) => (t in c ? c[t as Token] : t);
  return { scheme, dark, c, col };
}

/** Shadows from the kit: much softer in light, deeper in dark. */
export function shadow(dark: boolean, a = 0.5, y = 16, blur = 40) {
  const alpha = dark ? a : a > 0.2 ? a * 0.22 : a * 0.9;
  return { shadowColor: '#000', shadowOpacity: alpha, shadowRadius: blur / 2, shadowOffset: { width: 0, height: y }, elevation: Math.round(y / 2) };
}
export const softShadow = (dark: boolean) => (dark ? {} : shadow(false, 0.05, 4, 16));
