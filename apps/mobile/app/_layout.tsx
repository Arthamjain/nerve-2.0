// Root: fonts before first paint, the database, the theme, and the guard between onboarding and the app.
import { useEffect, useState } from 'react';
import { AppState, Platform, View } from 'react-native';
import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import * as Notifications from 'expo-notifications';
import { useFonts } from 'expo-font';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme, FONT_FILES } from '../src/theme';
import { initApp } from '../src/data/app';
import { useUi } from '../src/state/ui';
import { syncNow } from '../src/sync';
import { registerBackgroundSync } from '../src/sync/background';
import { loadSkiaWeb } from '../src/canvas/skiaWeb';
import { Button, Gap, T } from '../src/components/ui';
import { t } from '../src/i18n';
import { layout as L } from '@nerve/tokens';

SplashScreen.preventAutoHideAsync().catch(() => {});
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }) });

/** A screen that throws shows one calm message and a way back (ERR-14). */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  return (
    <ThemeProvider>
      <ErrorBody retry={retry} />
    </ThemeProvider>
  );
}
function ErrorBody({ retry }: { retry: () => Promise<void> }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.ground, justifyContent: 'center', padding: L.screenMargin }}>
      <T role="title">{t('error.screen.title')}</T>
      <Gap n={2} />
      <T role="body" color="text.mid">{t('error.screen.body')}</T>
      <Gap n={5} />
      <Button label={t('error.retry')} kind="primary" onPress={() => void retry()} />
    </View>
  );
}

function Shell() {
  const { c, dark } = useTheme();
  const onboarded = useUi((s) => s.onboarded);
  useEffect(() => { SystemUI.setBackgroundColorAsync(c.ground).catch(() => {}); }, [c.ground]);
  return (
    <View style={{ flex: 1, backgroundColor: c.ground }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.ground }, animation: 'slide_from_right' }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
          <Stack.Screen name="add" options={{ presentation: 'transparentModal', animation: 'fade' }} />
          <Stack.Screen name="explain/[score]" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="celebrate" options={{ presentation: 'transparentModal', animation: 'fade' }} />
          <Stack.Screen name="today/edit" options={{ animation: 'slide_from_bottom' }} />
          <Stack.Screen name="body/readiness" />
          <Stack.Screen name="body/sleep" />
          <Stack.Screen name="body/vitals" />
          <Stack.Screen name="body/stress" />
          <Stack.Screen name="body/energy" />
          <Stack.Screen name="body/vitality" />
          <Stack.Screen name="body/fitness" />
          <Stack.Screen name="move/load" />
          <Stack.Screen name="move/goals" />
          <Stack.Screen name="move/balance" />
          <Stack.Screen name="move/session" />
          <Stack.Screen name="move/workout/[id]" />
          <Stack.Screen name="you/seals" />
          <Stack.Screen name="you/trends" />
          <Stack.Screen name="you/journal" />
          <Stack.Screen name="you/year" />
          <Stack.Screen name="you/settings" />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        </Stack.Protected>
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(FONT_FILES);
  const [fontTimeout, setFontTimeout] = useState(false);
  const [skiaReady, setSkiaReady] = useState(Platform.OS !== 'web');
  const ready = useUi((s) => s.ready);

  useEffect(() => {
    const id = setTimeout(() => setFontTimeout(true), 4000); // never hold the splash on a font
    void loadSkiaWeb().then(() => setSkiaReady(true)).catch(() => setSkiaReady(true));
    initApp().catch((e) => {
      console.warn('startup failed', e);
      useUi.getState().set({ ready: true });
    });
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!ready) return;
    // stored data is drawn first; the sync runs after the first frame (FT-01, PF budgets)
    const frame = requestAnimationFrame(() => {
      setTimeout(() => {
        if (Platform.OS === 'android') void registerBackgroundSync();
        void syncNow();
      }, 300);
    });
    const sub = AppState.addEventListener('change', (st) => { if (st === 'active') void syncNow(); });
    return () => { cancelAnimationFrame(frame); sub.remove(); };
  }, [ready]);

  const fontsReady = fontsLoaded || !!fontError || fontTimeout;
  useEffect(() => { if (fontsReady && ready && skiaReady) SplashScreen.hideAsync().catch(() => {}); }, [fontsReady, ready, skiaReady]);
  if (!fontsReady || !ready || !skiaReady) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <Shell />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
