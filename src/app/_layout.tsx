import { Geist_300Light, Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, useFonts } from '@expo-google-fonts/geist';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { bloom, FxLayer } from '@/components/Motion';
import { useStore } from '@/data/store';
import { setupNotifications } from '@/services/notify';
import { startSync } from '@/services/sync';
import { loadSample } from '@/services/sample';
import { useTheme } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

function useHydrated() {
  const [h, setH] = useState(useStore.persist.hasHydrated());
  useEffect(() => useStore.persist.onFinishHydration(() => setH(true)), []);
  return h;
}

export default function RootLayout() {
  const [fonts] = useFonts({ Geist_300Light, Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  const hydrated = useHydrated();
  const { dark, c } = useTheme();
  const ready = fonts && hydrated;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
      if (Platform.OS !== 'web') setupNotifications();
      startSync();
      // web preview only: ?sample=1 fills the app with the sample month (used for screenshots)
      if (Platform.OS === 'web' && typeof location !== 'undefined' && location.search.includes('sample=1') && !useStore.getState().projects.length) {
        useStore.getState().set({ onboarded: true, name: 'Alex Morgan' });
        loadSample();
      }
      // web preview only: ?fx=1 plays the success drain (used for recordings)
      if (Platform.OS === 'web' && typeof location !== 'undefined' && location.search.includes('fx=1')) {
        setTimeout(() => bloom({ label: '+50m', sub: 'Block done', onCovered: () => {} }), 3200);
      }
    }
  }, [ready]);
  if (!ready) return null;

  const nav = dark ? DarkTheme : DefaultTheme;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c['bg/base'] }}>
      <ThemeProvider value={{ ...nav, colors: { ...nav.colors, background: c['bg/base'], card: c['bg/base'], text: c['text/primary'] } }}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c['bg/base'] }, animation: 'default' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="welcome" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="menu" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="add" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="focus" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
          <Stack.Screen name="break" options={{ animation: 'fade' }} />
          <Stack.Screen name="done" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="streak" options={{ animation: 'fade', presentation: 'fullScreenModal' }} />
        </Stack>
        <FxLayer />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
