import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScheme, useTheme } from '@/theme';
import { Button, Chip, Handle, Row, T } from '@/ui';

/** A bottom sheet on a tap-to-close scrim (the kit's overlay: elevated, 36-pt top corners). */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: c['state/scrim'] }} onPress={onClose} />
      <View style={{ backgroundColor: c['bg/elevated'], borderTopLeftRadius: 36, borderTopRightRadius: 36, paddingHorizontal: 20, paddingTop: 10, paddingBottom: Math.max(ins.bottom, 16), gap: 16, borderWidth: 1, borderColor: c['line/subtle'] }}>
        <Handle />
        {title ? <T v="Overline" c="text/tertiary">{title}</T> : null}
        {children}
      </View>
    </Modal>
  );
}

export function TimeSheet({ open, value, onClose, onSave, title = 'Time' }: { open: boolean; value: number; onClose: () => void; onSave: (min: number) => void; title?: string }) {
  const scheme = useScheme();
  const base = new Date(); base.setHours(Math.floor(value / 60), value % 60, 0, 0);
  const [d, setD] = useState(base);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <View style={{ alignItems: 'center' }}>
        <DateTimePicker value={d} mode="time" display="spinner" minuteInterval={5} themeVariant={scheme} onChange={(_, x) => x && setD(x)} />
      </View>
      <Button label="Done" full onPress={() => { onSave(d.getHours() * 60 + d.getMinutes()); onClose(); }} />
    </Sheet>
  );
}

export function DateSheet({ open, value, onClose, onSave, title = 'Date' }: { open: boolean; value: Date; onClose: () => void; onSave: (d: Date) => void; title?: string }) {
  const scheme = useScheme();
  const [d, setD] = useState(value);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <View style={{ alignItems: 'center' }}>
        <DateTimePicker value={d} mode="date" display="inline" themeVariant={scheme} onChange={(_, x) => x && setD(x)} />
      </View>
      <Button label="Done" full onPress={() => { onSave(d); onClose(); }} />
    </Sheet>
  );
}

export function ChoiceSheet<V extends string | number>({ open, onClose, title, options, value, onPick, multi }: { open: boolean; onClose: () => void; title: string; options: { label: string; value: V }[]; value: V | V[]; onPick: (v: V) => void; multi?: boolean }) {
  const sel = (v: V) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <Row gap={8} wrap>
        {options.map(o => <Chip key={String(o.value)} label={o.label} on={sel(o.value)} onPress={() => { onPick(o.value); if (!multi) onClose(); }} />)}
      </Row>
      {multi ? <Button label="Done" full onPress={onClose} /> : null}
    </Sheet>
  );
}
