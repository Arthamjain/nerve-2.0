// Edit Today (SC-03, image 10, FLOWS B9): dial size, blocks with remove and move, tiles as chips,
// blocks to add, presets, and restore. Every change saves at once; there is no Save.
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { layout as L, radius as R, size as SZ, space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import { ALL_BLOCKS, ALL_TILES, PRESETS, restoreLayout, useLayout, writeLayout, type BlockId, type Layout, type TileId } from '../../src/data/hooks';
import { tap } from '../../src/haptics';
import { Button, Card, Chip, Screen, SectionLabel, Segmented, T } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';

const TILE_LABEL: Record<TileId, string> = {
  hrv: 'tile.hrv', rhr: 'tile.rhr', steps: 'tile.steps', stress: 'tile.stress', momentum: 'tile.momentum', debt: 'tile.debt', sleepscore: 'tile.sleepscore', regularity: 'tile.regularity',
  needtonight: 'tile.needtonight', rr: 'tile.rr', temp: 'tile.temp', spo2: 'tile.spo2', load: 'tile.load', vo2: 'tile.vo2', energy: 'tile.energy', distance: 'tile.distance', kcal: 'tile.kcal', sleepinghr: 'tile.sleepinghr', brisk: 'tile.brisk',
};

export default function EditToday() {
  const { c } = useTheme();
  const { data: l } = useLayout();
  if (!l) return <Screen tabs={false}><View /></Screen>;
  const save = (next: Layout) => { tap('selection'); void writeLayout(next, 'user'); };
  const move = (b: BlockId, d: -1 | 1) => {
    const i = l.blocks.indexOf(b);
    const j = i + d;
    if (j < 0 || j >= l.blocks.length) return;
    const bl = [...l.blocks];
    [bl[i], bl[j]] = [bl[j], bl[i]];
    save({ ...l, blocks: bl });
  };
  const roundBtn = (icon: 'minus' | 'plus' | 'up' | 'down', label: string, onPress: () => void, filled: boolean) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: SZ.control, height: SZ.control, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 26, height: 26, borderRadius: R.full, backgroundColor: filled ? c['text.high'] : 'transparent', borderWidth: filled ? 0 : 1.5, borderColor: c['text.mid'], alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} color={filled ? c.ground : c['text.mid']} size={16} strokeWidth={2.4} />
      </View>
    </Pressable>
  );
  const header = (
    <View style={{ height: L.detailHeader, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: L.screenMargin }}>
      <T role="title">{t('edit.title')}</T>
      <Button kind="text" label={t('edit.done')} onPress={() => router.back()} />
    </View>
  );
  return (
    <Screen header={header} tabs={false}>
      <SectionLabel>{t('edit.dialsize')}</SectionLabel>
      <Segmented label={t('edit.dialsize')} value={l.dial} onChange={(k) => save({ ...l, dial: k })} options={[{ key: 'scores', label: t('edit.scores') }, { key: 'full', label: t('edit.full') }, { key: 'compact', label: t('edit.compact') }, { key: 'bar', label: t('edit.bar') }]} />
      <SectionLabel>{t('edit.onyour')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58, gap: S[1] }}>
          <View style={{ width: SZ.control, alignItems: 'center' }}><Icon name="lock" color={c['text.low']} size={20} /></View>
          <View style={{ flex: 1 }}><T role="heading">{t('edit.block.dial')}</T><T role="label" color="text.low">{t('edit.locked')}</T></View>
        </View>
        {l.blocks.map((b, i) => (
          <View key={b} style={{ borderTopWidth: 1, borderTopColor: c.line }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 58 }}>
              {roundBtn('minus', t('edit.remove', { x: t(`edit.block.${b}`) }), () => save({ ...l, blocks: l.blocks.filter((x) => x !== b) }), true)}
              <View style={{ flex: 1, minWidth: 0 }}><T role="heading" lines={1}>{t(`edit.block.${b}`)}</T></View>
              {i > 0 ? roundBtn('up', t('edit.up', { x: t(`edit.block.${b}`) }), () => move(b, -1), false) : <View style={{ width: SZ.control }} />}
              {i < l.blocks.length - 1 ? roundBtn('down', t('edit.down', { x: t(`edit.block.${b}`) }), () => move(b, 1), false) : <View style={{ width: SZ.control }} />}
            </View>
            {b === 'metrics' ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2], paddingBottom: S[3], paddingLeft: SZ.control }}>
                {l.tiles.map((x) => <Chip key={x} label={`${t(TILE_LABEL[x])}  −`} onPress={() => save({ ...l, tiles: l.tiles.filter((y) => y !== x) })} selected />)}
              </View>
            ) : null}
          </View>
        ))}
      </Card>
      {l.blocks.includes('metrics') ? (
        <View>
          <SectionLabel>{t('edit.tiles')}</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2] }}>
            {ALL_TILES.filter((x) => !l.tiles.includes(x)).map((x) => <Chip key={x} label={`+  ${t(TILE_LABEL[x])}`} onPress={() => save({ ...l, tiles: [...l.tiles, x] })} />)}
          </View>
        </View>
      ) : null}
      <SectionLabel>{t('edit.addable')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        {ALL_BLOCKS.filter((b) => !l.blocks.includes(b)).map((b, i) => (
          <View key={b} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
            {roundBtn('plus', t('edit.addx', { x: t(`edit.block.${b}`) }), () => save({ ...l, blocks: [...l.blocks, b] }), false)}
            <T role="body">{t(`edit.block.${b}`)}</T>
          </View>
        ))}
      </Card>
      <SectionLabel>{t('edit.presets')}</SectionLabel>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2] }}>
        {(Object.keys(PRESETS) as (keyof typeof PRESETS)[]).map((p) => <Chip key={p} label={t(`edit.preset.${p === 'sleep' ? 'sleep' : p}`)} onPress={() => { tap('selection'); void writeLayout(PRESETS[p], 'preset'); }} />)}
      </View>
      <Button kind="text" label={t('edit.restore')} onPress={() => void restoreLayout()} style={{ marginTop: S[4] }} />
    </Screen>
  );
}
