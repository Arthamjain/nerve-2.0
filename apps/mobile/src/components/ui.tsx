// Horizon primitives (T-025): text roles, cards, buttons, chips, switches, rows, headers.
// Every size, colour and string comes from tokens or t(); every control has a role, a label and a 48 target.
import { Component, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { alpha, layout as L, radius as R, size as SZ, space as S, stroke, withAlpha, type ColorName, type TypeRole } from '@nerve/tokens';
import { roleStyle, useTheme } from '../theme';
import { t } from '../i18n';
import { tap } from '../haptics';
import { Icon, type IconName } from './Icon';

export function T({ role = 'body', color = 'text.high', style, children, lines, center, right, fit, a11y }: {
  role?: TypeRole; color?: ColorName; style?: StyleProp<TextStyle>; children: ReactNode; lines?: number; center?: boolean; right?: boolean; fit?: boolean; a11y?: string;
}) {
  const { c } = useTheme();
  return (
    <Text
      numberOfLines={lines}
      adjustsFontSizeToFit={fit}
      minimumFontScale={fit ? 0.6 : undefined}
      maxFontSizeMultiplier={role === 'hero' || role === 'score' ? 1.3 : 2}
      accessibilityLabel={a11y}
      style={[roleStyle(role), { color: c[color], textAlign: center ? 'center' : right ? 'right' : 'left' }, style]}
    >
      {children}
    </Text>
  );
}

/** A number with its unit at 60% size in text.mid (TY-04). */
export function Num({ value, unit, role = 'stat', color = 'text.high', lines = 1 }: { value: string; unit?: string; role?: TypeRole; color?: ColorName; lines?: number }) {
  const { c } = useTheme();
  const base = roleStyle(role);
  return (
    <Text numberOfLines={lines} maxFontSizeMultiplier={1.3} style={[base, { color: c[color] }]}>
      {value}
      {unit ? <Text style={[roleStyle('label'), { fontSize: base.fontSize * 0.6, color: c['text.mid'] }]}>{` ${unit}`}</Text> : null}
    </Text>
  );
}

export function Card({ children, style, onPress, label, testID }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string; testID?: string }) {
  const { c } = useTheme();
  const base = { backgroundColor: c['surface.1'], borderRadius: R.card, padding: L.cardPadding };
  if (!onPress) return <View testID={testID} style={[base, style]}>{children}</View>;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={() => { tap('selection'); onPress(); }}
      style={({ pressed }) => [base, style, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      {children}
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'secondary', disabled, icon, style, flex }: {
  label: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'text'; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle>; flex?: boolean;
}) {
  const { c } = useTheme();
  const fill = kind === 'primary' ? c['text.high'] : kind === 'secondary' ? c['surface.1'] : 'transparent';
  const fg: ColorName = kind === 'primary' ? 'ground' : 'text.high';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => { tap('light'); onPress(); }}
      style={({ pressed }) => [
        { minHeight: SZ.control, borderRadius: R.control, backgroundColor: pressed && kind !== 'text' ? (kind === 'primary' ? c['text.mid'] : c['surface.2']) : fill, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: S[1], paddingHorizontal: S[3], opacity: disabled ? alpha.disabled : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        flex ? { flex: 1 } : null,
        style,
      ]}
    >
      {icon ? <Icon name={icon} color={c[fg]} size={SZ.icon - 4} /> : null}
      <T role="bodyStrong" color={fg} lines={1} fit>{label}</T>
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, dot }: { label: string; selected?: boolean; onPress?: () => void; dot?: ColorName }) {
  const { c } = useTheme();
  const inner = (
    <View style={{ height: SZ.chip + S[1] * 2, paddingHorizontal: S[3], borderRadius: R.full, backgroundColor: selected ? c['surface.2'] : c['surface.1'], borderWidth: onPress && !selected ? stroke.hairline : 0, borderColor: c.line, flexDirection: 'row', alignItems: 'center', gap: S[1] }}>
      {dot ? <View style={{ width: S[2], height: S[2], borderRadius: R.full, backgroundColor: c[dot] }} /> : null}
      <T role="label" color={selected || !onPress ? 'text.high' : 'text.mid'} lines={1}>{label}</T>
    </View>
  );
  if (!onPress) return inner;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected }} hitSlop={S[1]} onPress={() => { tap('selection'); onPress(); }}>
      {inner}
    </Pressable>
  );
}

export function Switch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { c } = useTheme();
  const knobGap = (SZ.switchH - SZ.switchKnob) / 2;
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} hitSlop={S[2]} onPress={() => { tap('selection'); onChange(!value); }}>
      <View style={{ width: SZ.switchW, height: SZ.switchH, borderRadius: R.full, backgroundColor: value ? c['text.high'] : c['surface.2'], justifyContent: 'center' }}>
        <View style={{ width: SZ.switchKnob, height: SZ.switchKnob, borderRadius: R.full, backgroundColor: value ? c.ground : c['text.mid'], marginLeft: value ? SZ.switchW - SZ.switchKnob - knobGap : knobGap }} />
      </View>
    </Pressable>
  );
}

export function Segmented<K extends string>({ options, value, onChange, label }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void; label: string }) {
  const { c } = useTheme();
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', height: SZ.control, borderRadius: R.control, backgroundColor: c['surface.1'], padding: S[0] }}>
      {options.map((o) => (
        <Pressable key={o.key} accessibilityRole="button" accessibilityLabel={o.label} accessibilityState={{ selected: o.key === value }} onPress={() => { tap('selection'); onChange(o.key); }}
          style={{ flex: 1, borderRadius: R.control - S[0], alignItems: 'center', justifyContent: 'center', backgroundColor: o.key === value ? c['surface.2'] : 'transparent' }}>
          <T role={o.key === value ? 'bodyStrong' : 'body'} color={o.key === value ? 'text.high' : 'text.mid'} lines={1} fit>{o.label}</T>
        </Pressable>
      ))}
    </View>
  );
}

/** A list row: title, optional detail, a value or control at the right, and a chevron when it opens something. */
export function Row({ title, detail, value, right, onPress, icon, last }: { title: string; detail?: string; value?: string; right?: ReactNode; onPress?: () => void; icon?: IconName; last?: boolean }) {
  const { c } = useTheme();
  const body = (
    <View style={{ minHeight: L.listRowMin, flexDirection: 'row', alignItems: 'center', gap: S[2], paddingVertical: S[1], borderBottomWidth: last ? 0 : stroke.hairline, borderBottomColor: c.line }}>
      {icon ? <Icon name={icon} color={c['text.mid']} /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <T role="body">{title}</T>
        {detail ? <T role="label" color="text.low">{detail}</T> : null}
      </View>
      {value ? <View style={{ flexShrink: 0, maxWidth: '45%' }}><T role="heading" right lines={2}>{value}</T></View> : null}
      {right}
      {onPress ? <Icon name="chevron" color={c['text.low']} size={SZ.icon - 6} /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, value].filter(Boolean).join(', ')} onPress={() => { tap('selection'); onPress(); }} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
      {body}
    </Pressable>
  );
}

export function SectionLabel({ children, right }: { children: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: L.sectionGapAbove, marginBottom: L.sectionGapBelow, gap: S[2] }}>
      <View style={{ flex: 1, minWidth: 0 }}><T role="heading" color="text.mid">{children}</T></View>
      {right}
    </View>
  );
}

/** A scrolling screen with the margin, the safe area and room for the tab bar (L-16). */
export function Screen({ children, header, tabs = true, scroll = true, refresh }: { children: ReactNode; header?: ReactNode; tabs?: boolean; scroll?: boolean; refresh?: ReactNode }) {
  const { c } = useTheme();
  const ins = useSafeAreaInsets();
  const pad = { paddingHorizontal: L.screenMargin, paddingBottom: (tabs ? L.tabBar + ins.bottom : ins.bottom) + L.scrollBottomExtra, width: '100%' as const, maxWidth: L.maxContent, alignSelf: 'center' as const };
  return (
    <View style={{ flex: 1, backgroundColor: c.ground, paddingTop: ins.top + S[1] }}>
      {header}
      {scroll ? (
        <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false} refreshControl={refresh as never}>
          {children}
        </ScrollView>
      ) : (
        <View style={[pad, { flex: 1 }]}>{children}</View>
      )}
    </View>
  );
}

/** L-12: back chevron, title, optional subtitle at the right. */
export function DetailHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ height: L.detailHeader, flexDirection: 'row', alignItems: 'center', paddingLeft: S[1], paddingRight: L.screenMargin, gap: S[1], width: '100%', maxWidth: L.maxContent, alignSelf: 'center' }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('detail.back')} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: SZ.control, height: SZ.control, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="back" color={c['text.high']} />
      </Pressable>
      <View style={{ flex: 1, minWidth: 0 }}><T role="title" lines={1} fit>{title}</T></View>
      {subtitle ? <T role="label" color="text.mid" lines={1}>{subtitle}</T> : null}
      {right}
    </View>
  );
}

export function Divider() {
  const { c } = useTheme();
  return <View style={{ height: stroke.hairline, backgroundColor: c.line }} />;
}

export function Gap({ n = 3 }: { n?: number }) {
  return <View style={{ height: S[n] }} />;
}

export function Banner({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ minHeight: SZ.banner, backgroundColor: c['surface.2'], borderRadius: R.control, paddingHorizontal: S[3], paddingVertical: S[1], flexDirection: 'row', alignItems: 'center', gap: S[2], marginBottom: S[2] }}>
      <View style={{ flex: 1, minWidth: 0 }}><T role="label" color="text.high">{text}</T></View>
      {action && onPress ? (
        <Pressable accessibilityRole="button" accessibilityLabel={action} hitSlop={S[2]} onPress={onPress}>
          <T role="label" color="text.high" style={{ textDecorationLine: 'underline' }}>{action}</T>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Empty({ title, body, action, onPress, icon = 'today' }: { title: string; body: string; action?: string; onPress?: () => void; icon?: IconName }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: S[7], gap: S[2] }}>
      <Icon name={icon} color={c['text.low']} size={SZ.icon * 1.6} />
      <T role="heading" center>{title}</T>
      <T role="body" color="text.mid" center>{body}</T>
      {action && onPress ? <Button label={action} onPress={onPress} kind="primary" style={{ marginTop: S[2], alignSelf: 'stretch' }} /> : null}
    </View>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { c } = useTheme();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: S[0] }}>
      <T role="label" color="text.mid">{label}</T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={c['text.low']}
        style={[roleStyle('body'), { color: c['text.high'], backgroundColor: c['surface.1'], borderRadius: R.control, minHeight: SZ.control, paddingHorizontal: S[3] }, style]}
        {...rest}
      />
    </View>
  );
}

/** ERR-14: a failure inside one block shows one line in that block only. */
export class BlockBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.warn('block failed', e); }
  render() {
    if (this.state.failed) return <BlockError />;
    return this.props.children;
  }
}
function BlockError() {
  return <Card><T role="label" color="text.mid">{t('state.blockerror')}</T></Card>;
}

export const tint = (hex: string) => withAlpha(hex, alpha.trackTint);
export const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' }, grow: { flex: 1, minWidth: 0 } });
