// The add sheet (C-30): rises from the bottom over a 40% scrim; tapping outside closes it.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { alpha, palettes, radius as R, size as SZ, space as S, withAlpha } from '@nerve/tokens';
import { useTheme } from '../src/theme';
import { t } from '../src/i18n';
import { getDb, todayStr } from '../src/data/app';
import { syncNow } from '../src/sync';
import { useUi } from '../src/state/ui';
import { tap } from '../src/haptics';
import { Button, Field, T } from '../src/components/ui';
import { Icon, type IconName } from '../src/components/Icon';

export default function Add() {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  const [note, setNote] = useState<string | null>(null);
  const go = (to: string) => { tap('selection'); router.back(); setTimeout(() => router.push(to as never), 60); };
  const items: { key: string; icon: IconName; onPress: () => void }[] = [
    { key: 'strength', icon: 'strength', onPress: () => go('/move/session') },
    { key: 'breathe', icon: 'breathe', onPress: () => go('/body/stress') },
    { key: 'journal', icon: 'journal', onPress: () => go('/you/journal') },
    { key: 'feel', icon: 'sun', onPress: () => go('/body/readiness') },
    { key: 'note', icon: 'note', onPress: () => setNote('') },
    { key: 'sync', icon: 'sync', onPress: () => { void syncNow(); router.back(); } },
  ];
  const saveNote = async () => {
    const db = await getDb();
    const text = (note ?? '').trim().slice(0, 80);
    if (text) await db.run('INSERT INTO day_note (date, text) VALUES (?, ?) ON CONFLICT (date) DO UPDATE SET text = excluded.text', [todayStr(), text]);
    useUi.getState().bump();
    router.back();
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('detail.back')} onPress={() => router.back()} style={{ flex: 1, backgroundColor: withAlpha(palettes.dark.ground, alpha.scrim), justifyContent: 'flex-end' }}>
      <Pressable onPress={() => undefined} style={{ backgroundColor: c['surface.1'], borderTopLeftRadius: R.sheet, borderTopRightRadius: R.sheet, paddingHorizontal: S[5], paddingBottom: ins.bottom + S[5], paddingTop: S[2] }}>
        <View style={{ alignSelf: 'center', width: SZ.grabberW, height: SZ.grabberH, borderRadius: R.full, backgroundColor: c['text.low'], marginBottom: S[3] }} />
        <T role="title">{t('add.title')}</T>
        {note === null ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: S[3] }}>
            {items.map((it) => (
              <Pressable key={it.key} accessibilityRole="button" accessibilityLabel={t(`add.${it.key}`)} onPress={it.onPress}
                style={({ pressed }) => ({ width: '33.33%', minHeight: 88, alignItems: 'center', justifyContent: 'center', gap: S[1], borderRadius: R.control, backgroundColor: pressed ? c['surface.2'] : 'transparent' })}>
                <Icon name={it.icon} color={c['text.high']} size={28} />
                <T role="label" center lines={2}>{t(`add.${it.key}`)}</T>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={{ gap: S[3], marginTop: S[3] }}>
            <Field label={t('add.note')} placeholder={t('add.note.placeholder')} value={note} maxLength={80} onChangeText={setNote} autoFocus />
            <Button kind="primary" label={t('add.note.save')} onPress={() => void saveNote()} />
          </View>
        )}
      </Pressable>
    </Pressable>
  );
}
