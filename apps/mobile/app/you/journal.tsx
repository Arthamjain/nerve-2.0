// Journal (SC-23, SPEC 7.12): tonight's check-in, and insights that pass the permutation test. The line
// says "on days after", never a cause (VO-04).
import { Pressable, View } from 'react-native';
import { addDays, dateSeed, insight } from '@nerve/engine';
import { radius as R, space as S } from '@nerve/tokens';
import { useTheme } from '../../src/theme';
import { t } from '../../src/i18n';
import { getDb, todayStr, useQuery } from '../../src/data/app';
import { useUi } from '../../src/state/ui';
import { tap } from '../../src/haptics';
import { Card, DetailHeader, Screen, SectionLabel, T } from '../../src/components/ui';

const BEHAVIOURS = ['alcohol', 'caffeine', 'latemeal', 'screens', 'stretch', 'outside', 'stressful'];

async function answer(date: string, id: string, v: number) {
  const db = await getDb();
  await db.run('INSERT INTO journal_entry (date, behaviour_id, answer) VALUES (?,?,?) ON CONFLICT (date, behaviour_id) DO UPDATE SET answer = excluded.answer', [date, id, v]);
  useUi.getState().bump();
}

export default function Journal() {
  const { c } = useTheme();
  const today = todayStr();
  const { data } = useQuery(async (db) => {
    const tonight = await db.all<{ behaviour_id: string; answer: number }>('SELECT behaviour_id, answer FROM journal_entry WHERE date = ?', [today]);
    const all = await db.all<{ date: string; behaviour_id: string; answer: number }>('SELECT date, behaviour_id, answer FROM journal_entry WHERE date >= ?', [addDays(today, -90)]);
    const ready = await db.all<{ date: string; value: number | null }>(`SELECT date, value FROM day_score WHERE key = 'readiness' AND date >= ?`, [addDays(today, -90)]);
    return { tonight, all, ready };
  }, [today]);
  const mine = new Map((data?.tonight ?? []).map((r) => [r.behaviour_id, r.answer]));
  const readyBy = new Map((data?.ready ?? []).map((r) => [r.date, r.value]));
  const lines = BEHAVIOURS.map((b) => {
    const yes: number[] = [];
    const no: number[] = [];
    for (const e of (data?.all ?? []).filter((x) => x.behaviour_id === b)) {
      const next = readyBy.get(addDays(e.date, 1));
      if (next === null || next === undefined) continue;
      (e.answer ? yes : no).push(next);
    }
    const r = insight(yes, no, dateSeed(today));
    return r.show ? t('journal.insight.line', { behaviour: t(`journal.${b}`).toLowerCase(), n: Math.abs(r.gap_shown), direction: t(r.gap > 0 ? 'journal.insight.higher' : 'journal.insight.lower') }) : null;
  }).filter((x): x is string => !!x);
  return (
    <Screen header={<DetailHeader title={t('journal.title')} />}>
      <SectionLabel>{t('journal.tonight')}</SectionLabel>
      <Card style={{ paddingVertical: S[1] }}>
        {BEHAVIOURS.map((b, i) => (
          <View key={b} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, gap: S[2], borderBottomWidth: i === BEHAVIOURS.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
            <View style={{ flex: 1, minWidth: 0 }}><T role="body">{t(`journal.${b}`)}</T></View>
            <View style={{ flexDirection: 'row', borderRadius: R.control, backgroundColor: c['surface.2'], padding: S[0] / 2 }}>
              {[1, 0].map((v) => {
                const on = mine.get(b) === v;
                return (
                  <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${t(`journal.${b}`)}, ${t(v ? 'journal.yes' : 'journal.no')}`}
                    onPress={() => { tap('selection'); void answer(today, b, v); }}
                    style={{ minWidth: 60, minHeight: 40, borderRadius: R.control - 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c['text.high'] : 'transparent' }}>
                    <T role="label" color={on ? 'ground' : 'text.mid'}>{t(v ? 'journal.yes' : 'journal.no')}</T>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </Card>
      <SectionLabel>{t('journal.insights')}</SectionLabel>
      {lines.length ? lines.map((l, i) => <Card key={i} style={{ marginBottom: S[2] }}><T role="body">{l}</T></Card>) : <T role="body" color="text.mid">{t('journal.insight.none')}</T>}
    </Screen>
  );
}
