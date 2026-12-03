import * as Haptics from 'expo-haptics';

import { useStore } from '@/data/store';

const on = () => useStore.getState().settings.haptics;
export const tapH = () => on() && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
export const selectH = () => on() && Haptics.selectionAsync().catch(() => {});
export const successH = () => on() && Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
export const heavyH = () => on() && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
