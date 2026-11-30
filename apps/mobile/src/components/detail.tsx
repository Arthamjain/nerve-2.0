// Detail screen parts: the hero numeral with its chip and two lines, and the Explain button.
import type { ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { layout as L, space as S, typeRoles, type ColorName } from '@nerve/tokens';
import { t } from '../i18n';
import { Button, Chip, T } from './ui';

/** Hero numeral at the left, chip and two lines at the right. The numeral shrinks before anything overlaps. */
export function Hero({ value, color = 'text.high', chip, dot, line1, line2 }: { value: string; color?: ColorName; chip?: string; dot?: ColorName; line1?: string; line2?: string }) {
  const { width } = useWindowDimensions();
  const content = Math.min(width, L.maxContent) - L.screenMargin * 2;
  // the hero takes at most 45% of the row; long values (7 h 00) step down a role
  const long = value.length > 4;
  const size = Math.min(typeRoles.hero.size, (content * 0.45) / Math.max(1.6, value.length * 0.5));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: S[4], marginTop: S[2] }}>
      <View style={{ maxWidth: '48%' }}>
        <T role={long ? 'display' : 'hero'} color={color} lines={1} fit style={long ? undefined : { fontSize: size, lineHeight: size * 0.95 }}>{value}</T>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: S[2] }}>
        {chip ? <View style={{ alignSelf: 'flex-start' }}><Chip label={chip} dot={dot} /></View> : null}
        {line1 ? <T role="body">{line1}</T> : null}
        {line2 ? <T role="body" color="text.mid">{line2}</T> : null}
      </View>
    </View>
  );
}

export function ExplainButton({ score }: { score: 'readiness' | 'load' | 'sleep' | 'energy' }) {
  return <Button label={t('detail.explain')} onPress={() => router.push(`/explain/${score}` as never)} style={{ marginTop: S[5] }} />;
}

export function Stat({ label, value, unit, note }: { label: string; value: string; unit?: string; note?: string }) {
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <T role="label" color="text.mid" lines={1}>{label}</T>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: S[1], flexWrap: 'wrap' }}>
        <T role="stat" lines={1} fit>{value}</T>
        {unit ? <T role="label" color="text.mid">{unit}</T> : null}
      </View>
      {note ? <T role="micro" color="text.low">{note}</T> : null}
    </View>
  );
}

export function Pair({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: L.gridGap }}>{children}</View>;
}
