// L-13 to L-15: four tabs and the add button, which opens a sheet rather than a route of its own.
import { Pressable, View } from 'react-native';
import { Tabs, router } from 'expo-router';
import type { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout as L, radius as R, size as SZ, space as S, stroke } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import { tap } from '../../src/haptics';
import { Icon, type IconName } from '../../src/components/Icon';
import { T } from '../../src/components/ui';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const ITEMS: { name: string; key: string; icon: IconName }[] = [
  { name: 'index', key: 'today', icon: 'today' },
  { name: 'body', key: 'body', icon: 'body' },
  { name: 'move', key: 'move', icon: 'move' },
  { name: 'you', key: 'you', icon: 'you' },
];

function TabBar({ state }: BottomTabBarProps) {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  const active = state.routes[state.index]?.name;
  const slot = (it: (typeof ITEMS)[number]) => {
    const on = active === it.name;
    return (
      <Pressable key={it.name} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={t(`tab.${it.key}`)}
        onPress={() => { tap('selection'); router.navigate((it.name === 'index' ? '/' : `/${it.name}`) as never); }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: S[0], minHeight: SZ.control }}>
        <Icon name={it.icon} color={on ? c['text.high'] : c['text.low']} />
        <T role="micro" color={on ? 'text.high' : 'text.low'} lines={1}>{t(`tab.${it.key}`)}</T>
      </Pressable>
    );
  };
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: L.tabBar + ins.bottom, paddingBottom: ins.bottom, backgroundColor: c['surface.1'], borderTopWidth: stroke.hairline, borderTopColor: c.line, flexDirection: 'row', alignItems: 'center' }}>
      {slot(ITEMS[0])}
      {slot(ITEMS[1])}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('tab.add')} onPress={() => { tap('light'); router.push('/add'); }}
          style={({ pressed }) => ({ width: SZ.addButton + S[1], height: SZ.addButton + S[1], borderRadius: R.full, backgroundColor: c['text.high'], alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.94 : 1 }] })}>
          <Icon name="plus" color={c.ground} strokeWidth={2.5} />
        </Pressable>
      </View>
      {slot(ITEMS[2])}
      {slot(ITEMS[3])}
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.ground }, animation: 'fade' }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="body" />
      <Tabs.Screen name="move" />
      <Tabs.Screen name="you" />
    </Tabs>
  );
}
