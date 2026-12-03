import { View } from 'react-native';

import { famOfColor } from '@/data/derive';
import type { ProjectColor } from '@/data/types';
import { useTheme } from '@/theme';
import { Press, Row, Tile } from '@/ui';

/** The four tile colours a project can take. */
export const PROJECT_COLORS: ProjectColor[] = ['orange', 'green', 'blue', 'pink'];

/** Colour swatches, shown as the real tile gradient. */
export function ColorPicker({ value, onChange }: { value: ProjectColor; onChange: (c: ProjectColor) => void }) {
  const { c } = useTheme();
  return (
    <Row gap={12}>
      {PROJECT_COLORS.map(col => (
        <Press key={col} onPress={() => onChange(col)} style={{ width: 44, height: 44, borderRadius: 22, padding: 3, borderWidth: 2, borderColor: value === col ? c['text/primary'] : 'transparent' }}>
          <Tile fam={famOfColor(col)} radius={19} style={{ flex: 1 }}><View /></Tile>
        </Press>
      ))}
    </Row>
  );
}

