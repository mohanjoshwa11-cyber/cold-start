import { Text, type TextProps, type TextStyle } from 'react-native';

import { FONT, TYPE, type Token, type TypeStyle, useTheme } from '@/theme';

export type TProps = TextProps & {
  v?: TypeStyle;
  c?: Token | string;
  w?: 300 | 400 | 500 | 600 | 700;
  align?: TextStyle['textAlign'];
  strike?: boolean;
  style?: TextStyle | TextStyle[];
};

export function textStyle(v: TypeStyle, w?: number): TextStyle {
  const [size, lh, weight, track, upper] = TYPE[v] as readonly [number, number, number, number, boolean?];
  const wt = w || weight;
  return {
    fontFamily: FONT[wt] || FONT[400],
    fontSize: size,
    lineHeight: lh,
    letterSpacing: (track / 100) * size,
    textTransform: upper ? 'uppercase' : undefined,
  };
}

/** Text in the kit's type scale, coloured by a semantic token. */
export function T({ v = 'Body/M', c = 'text/primary', w, align, strike, style, ...rest }: TProps) {
  const { col } = useTheme();
  return (
    <Text
      {...rest}
      style={[textStyle(v, w), { color: col(c), textAlign: align }, strike ? { textDecorationLine: 'line-through' } : null, style as TextStyle]}
    />
  );
}
