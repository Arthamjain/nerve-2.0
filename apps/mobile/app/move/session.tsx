// Strength session (SC-38, image 16, FLOWS K8): one exercise at a time, last time's numbers filled in,
// one tap per set, a rest ring after each tick, the plate calculator, and a draft that survives a kill.
import { useEffect, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { civilDate, plates, PLATES, rhu } from '@nerve/engine';
import { radius as R, size as SZ, space as S } from '@nerve/tokens';
import { useTheme, roleStyle } from '../../src/theme';
import { t } from '../../src/i18n';
import * as F from '../../src/format';
import { getDb, nowOffset, recomputeFrom } from '../../src/data/app';
import { tap } from '../../src/haptics';
import { Button, Card, Chip, DetailHeader, Gap, Screen, T } from '../../src/components/ui';
import { Ring } from '../../src/components/charts';
import { Icon } from '../../src/components/Icon';

const ROUTINES: Record<string, string[]> = {
  upper: ['bench', 'row', 'ohp', 'pullup', 'curl', 'pushdown', 'lateral'],
  lower: ['squat', 'rdl', 'lunge', 'legpress', 'calf', 'plank'],
  full: ['squat', 'bench', 'dbrow', 'ohp', 'rdl', 'plank'],
};
const REST_S = 90;

interface SetRow { kg: string; reps: string; done: boolean; last: { kg: number; reps: number } | null }
interface Draft { routine: string; started: number; ex: number; sets: Record<string, SetRow[]> }

async function lastTime(db: Awaited<ReturnType<typeof getDb>>, ex: string): Promise<{ kg: number; reps: number }[]> {
  const w = await db.all<{ workout_id: string }>('SELECT workout_id FROM strength_set WHERE exercise_id = ? ORDER BY done_utc DESC LIMIT 1', [ex]);
  if (!w.length) return [];
  return db.all<{ kg: number; reps: number }>('SELECT kg, reps FROM strength_set WHERE workout_id = ? AND exercise_id = ? ORDER BY set_no', [w[0].workout_id, ex]);
}

export default function Session() {
  const { c } = useTheme();
  const [d, setD] = useState<Draft | null>(null);
  const [restAt, setRestAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [effort, setEffort] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);

  // resume a draft left by a killed app (EC-40)
  useEffect(() => {
    void getDb().then(async (db) => {
      const r = await db.all<{ value: string }>(`SELECT value FROM ui_state WHERE key = 'session.draft'`);
      if (r.length) setD(JSON.parse(r[0].value) as Draft);
    });
  }, []);
  useEffect(() => {
    if (!d) return;
    void getDb().then((db) => db.run(`INSERT INTO ui_state (key, value) VALUES ('session.draft', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value`, [JSON.stringify(d)]));
  }, [d]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const start = async (routine: string) => {
    const db = await getDb();
    const sets: Record<string, SetRow[]> = {};
    for (const ex of ROUTINES[routine]) {
      const prev = await lastTime(db, ex);
      const n = Math.max(3, prev.length);
      sets[ex] = Array.from({ length: n }, (_, i) => ({ kg: '', reps: '', done: false, last: prev[i] ?? prev[prev.length - 1] ?? null }));
    }
    setD({ routine, started: Date.now(), ex: 0, sets });
  };

  const header = <DetailHeader title={d ? t(`session.routine.${d.routine}`) : t('session.title')} subtitle={d ? F.duration((now - d.started) / 60000) : undefined} />;
  if (!d) {
    return (
      <Screen header={header} tabs={false}>
        <T role="heading" style={{ marginVertical: S[3] }}>{t('session.pick')}</T>
        <View style={{ gap: S[3] }}>
          {Object.keys(ROUTINES).map((r) => (
            <Card key={r} onPress={() => void start(r)} label={t(`session.routine.${r}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
              <View style={{ flex: 1 }}>
                <T role="heading">{t(`session.routine.${r}`)}</T>
                <T role="label" color="text.mid">{t('session.routine.meta', { n: ROUTINES[r].length, m: ROUTINES[r].length * 7 })}</T>
              </View>
              <View style={{ width: 44, height: 44, borderRadius: R.full, backgroundColor: c['surface.2'], alignItems: 'center', justifyContent: 'center' }}><Icon name="play" color={c['text.high']} size={18} /></View>
            </Card>
          ))}
        </View>
      </Screen>
    );
  }

  const exs = ROUTINES[d.routine];
  const ex = exs[d.ex];
  const rows = d.sets[ex];
  const update = (i: number, p: Partial<SetRow>) => setD({ ...d, sets: { ...d.sets, [ex]: rows.map((r, k) => (k === i ? { ...r, ...p } : r)) } });
  const kgOf = (r: SetRow) => (r.kg ? Number(r.kg) : r.last?.kg ?? 0);
  const repsOf = (r: SetRow) => (r.reps ? Number(r.reps) : r.last?.reps ?? 0);
  const best = rows.map((r) => r.last).filter(Boolean).reduce((a, b) => (b && (!a || b.kg > a.kg) ? b : a), null as { kg: number; reps: number } | null);
  const current = rows.find((r) => !r.done) ?? rows[rows.length - 1];
  const target = kgOf(current);
  const pl = plates(target, PLATES.bar, PLATES.plates);
  const restLeft = restAt ? Math.max(0, REST_S - Math.floor((now - restAt) / 1000)) : 0;

  const finish = async () => {
    const db = await getDb();
    const id = `nerve-${d.started}`;
    const end = Date.now();
    const off = nowOffset();
    const date = civilDate(d.started, off);
    await db.tx(async () => {
      await db.run('INSERT INTO workout (id, start_utc, end_utc, offset_min, date, type, title, source, effort) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT (id) DO UPDATE SET end_utc = excluded.end_utc, effort = excluded.effort',
        [id, d.started, Math.max(end, d.started + 60000), off, date, 'strength', t(`session.routine.${d.routine}`), 'nerve', effort]);
      for (const e of exs) {
        let n = 0;
        for (const r of d.sets[e]) {
          if (!r.done) continue;
          n++;
          await db.run('INSERT INTO strength_set (id, workout_id, exercise_id, set_no, kg, reps, done_utc) VALUES (?,?,?,?,?,?,?) ON CONFLICT (id) DO NOTHING', [`${id}-${e}-${n}`, id, e, n, kgOf(r), repsOf(r), end]);
        }
      }
      await db.run(`DELETE FROM ui_state WHERE key = 'session.draft'`);
    });
    await recomputeFrom(date, { silent: true });
    router.back();
  };

  const field = (value: string, ph: string, onChange: (v: string) => void, done: boolean, label: string) => (
    <TextInput accessibilityLabel={label} keyboardType="decimal-pad" value={value} placeholder={ph} placeholderTextColor={c['text.low']} onChangeText={onChange}
      style={[roleStyle('heading'), { minWidth: 64, minHeight: 44, textAlign: 'center', borderRadius: R.control, backgroundColor: c['surface.2'], color: done ? c['text.high'] : c['text.high'] }]} />
  );

  return (
    <Screen header={header} tabs={false}>
      <T role="label" color="text.mid">{t('session.exercise', { n: d.ex + 1, total: exs.length })}</T>
      <T role="title">{t(`exercise.${ex}`)}</T>
      <T role="label" color="text.mid">{best ? t('session.lasttime', { sets: rows.filter((r) => r.last).length, kg: best.kg, reps: best.reps }) : t('session.firsttime')}</T>
      <Gap n={3} />
      <Card style={{ gap: S[1] }}>
        <View style={{ flexDirection: 'row', gap: S[3] }}>
          <View style={{ width: S[5] }}><T role="micro" color="text.low">{t('unit.set')}</T></View>
          <View style={{ flex: 1, alignItems: 'center' }}><T role="micro" color="text.low">{t('unit.kg')}</T></View>
          <View style={{ flex: 1, alignItems: 'center' }}><T role="micro" color="text.low">{t('unit.reps')}</T></View>
          <View style={{ width: SZ.control }} />
        </View>
        {rows.map((r, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: S[3] }}>
            <View style={{ width: S[5] }}><T role="label">{String(i + 1)}</T></View>
            <View style={{ flex: 1 }}>{field(r.kg, r.last ? String(r.last.kg) : '0', (v) => update(i, { kg: v }), r.done, `${t('unit.set')} ${i + 1} ${t('unit.kg')}`)}</View>
            <View style={{ flex: 1 }}>{field(r.reps, r.last ? String(r.last.reps) : '8', (v) => update(i, { reps: v }), r.done, `${t('unit.set')} ${i + 1} ${t('unit.reps')}`)}</View>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: r.done }} accessibilityLabel={`${t('unit.set')} ${i + 1}`}
              onPress={() => { tap('success'); update(i, { done: !r.done, kg: r.kg || String(r.last?.kg ?? ''), reps: r.reps || String(r.last?.reps ?? 8) }); if (!r.done) setRestAt(Date.now()); }}
              style={{ width: SZ.control, height: SZ.control, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ width: 34, height: 34, borderRadius: R.full, borderWidth: r.done ? 0 : 2, borderColor: c.line, backgroundColor: r.done ? c['text.high'] : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                {r.done ? <Icon name="check" color={c.ground} size={18} strokeWidth={2.5} /> : null}
              </View>
            </Pressable>
          </View>
        ))}
        <Button kind="text" label={t('session.addset')} onPress={() => setD({ ...d, sets: { ...d.sets, [ex]: [...rows, { kg: '', reps: '', done: false, last: rows[rows.length - 1]?.last ?? null }] } })} />
      </Card>
      {restAt && restLeft > 0 ? (
        <View style={{ alignItems: 'center', marginTop: S[4], gap: S[1] }}>
          <Ring share={restLeft / REST_S} sizePx={SZ.restRing * 2}><T role="stat">{String(restLeft)}</T></Ring>
          <T role="label" color="text.mid">{t('session.rest', { x: REST_S })}</T>
        </View>
      ) : null}
      {target >= PLATES.bar ? (
        <Card style={{ marginTop: S[4] }}>
          <T role="label" color="text.mid">{t('session.plates', { kg: target, bar: PLATES.bar })}</T>
          <T role="heading">{pl.per_side.length ? t('session.plateside', { list: pl.per_side.join(' + ') }) : t('session.platebar')}</T>
        </Card>
      ) : null}
      <Gap n={4} />
      <View style={{ flexDirection: 'row', gap: S[3] }}>
        <Button flex label={t('session.prev')} disabled={d.ex === 0} onPress={() => setD({ ...d, ex: d.ex - 1 })} />
        {d.ex < exs.length - 1 ? <Button flex label={t('session.next')} onPress={() => setD({ ...d, ex: d.ex + 1 })} /> : null}
        <Button flex kind="primary" label={t('session.finish')} onPress={() => setFinishing(true)} />
      </View>
      {finishing ? (
        <Card style={{ marginTop: S[4], gap: S[3] }}>
          <T role="heading">{t('session.effort')}</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: S[2] }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((e) => <Chip key={e} label={String(e)} selected={effort === e} onPress={() => setEffort(e)} />)}
          </View>
          <Button kind="primary" label={t('session.finish')} onPress={() => void finish()} />
        </Card>
      ) : null}
      <View style={{ height: rhu(S[6]) }} />
    </Screen>
  );
}
