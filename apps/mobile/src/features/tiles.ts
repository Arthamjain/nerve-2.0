// Metric tiles (C-11, SPEC 8.6): label, value, the user's usual, 7-day sparkline and direction, all read
// from stored summaries. A tile shows the same stored number as its detail screen.
import { hourOfDay, rhu, type DaySummary } from '@nerve/engine';
import type { Palette } from '@nerve/tokens';
import { t } from '../i18n';
import * as F from '../format';
import { avg, dirOf, type TileId } from '../data/hooks';

export interface TileView { label: string; value: string; unit?: string; usual: string; spark: (number | null)[]; color: string; dir: 'up' | 'down' | 'flat' | null; route: string; quietHides: boolean }

export function tileView(id: TileId, today: DaySummary, week: DaySummary[], c: Palette): TileView {
  const days = [...week.filter((d) => d.date < today.date), today].slice(-8); // lint-tokens-ok: TypeScript generics, not JSX
  const col = (f: (d: DaySummary) => number | null) => days.map(f);
  const usualOf = (v: number | null, fmt: (x: number) => string) => (v === null ? t('tile.nodata') : t('usual', { x: fmt(v) }));
  const mk = (p: Partial<TileView> & Pick<TileView, 'label' | 'value' | 'spark'>): TileView => ({ usual: '', color: c['text.mid'], dir: dirOf(p.spark), route: '/body/readiness', quietHides: false, ...p });
  const b = today.baselines;
  switch (id) {
    case 'hrv': {
      const v = col((d) => d.nightly.hrv);
      return mk({ label: t('tile.hrvshort'), value: F.whole(today.nightly.hrv), unit: t('unit.ms'), usual: usualOf(b.hrv ? Math.exp(b.hrv.median) : null, (x) => `${rhu(x)} ${t('unit.ms')}`), spark: v, color: c.sleep, route: '/body/vitals' });
    }
    case 'rhr': {
      const v = col((d) => d.nightly.rhr);
      return mk({ label: t('tile.rhr'), value: F.whole(today.nightly.rhr), unit: t('unit.bpm'), usual: usualOf(b.rhr?.median ?? null, (x) => `${rhu(x)} ${t('unit.bpm')}`), spark: v, color: c.sleep, route: '/body/vitals' });
    }
    case 'rr':
      return mk({ label: t('tile.rr'), value: F.oneDecimal(today.nightly.rr), unit: t('unit.perMin'), usual: usualOf(b.rr?.median ?? null, (x) => F.oneDecimal(x)), spark: col((d) => d.nightly.rr), color: c.sleep, route: '/body/vitals' });
    case 'temp':
      return mk({ label: t('tile.temp'), value: F.tempDev(today.nightly.temp), usual: usualOf(0, () => F.tempDev(0)), spark: col((d) => d.nightly.temp), color: c.sleep, route: '/body/vitals' });
    case 'spo2':
      return mk({ label: t('tile.spo2'), value: F.whole(today.nightly.spo2), unit: t('unit.percent'), usual: `${t('estimate')}`, spark: col((d) => d.nightly.spo2), color: c.sleep, route: '/body/vitals' });
    case 'steps': {
      // on an open day the usual is what earlier days had reached by the same hour
      const upTo = today.isToday && today.newest !== null ? hourOfDay(today.newest, today.sleep?.off ?? -new Date().getTimezoneOffset()) : 23;
      const prev = avg(week.filter((d) => d.date < today.date && d.state !== 'notworn').map((d) => d.hourly.steps.slice(0, upTo + 1).reduce((a, b) => a + b, 0))); // lint-tokens-ok: TypeScript generics, not JSX
      return mk({ label: t('tile.steps'), value: F.count(today.steps), usual: prev === null ? t('tile.nodata') : t(today.isToday ? 'usualbynow' : 'usual', { x: F.count(prev) }), spark: col((d) => (d.state === 'notworn' ? null : d.steps)), color: c.burn, route: '/move/goals' });
    }
    case 'distance':
      return mk({ label: t('tile.distance'), value: F.km(today.metres), usual: t('usual', { x: F.km(avg(week.map((d) => d.metres))) }), spark: col((d) => d.metres), color: c.burn, route: '/move/goals' });
    case 'kcal':
      return mk({ label: t('tile.kcal'), value: F.count(today.three.burn), unit: t('unit.kcal'), usual: t('usual', { x: F.count(avg(week.map((d) => d.three.burn))) }), spark: col((d) => d.three.burn), color: c.burn, route: '/move/goals' });
    case 'stress': {
      const s = today.stress.now;
      const lvl = s === null ? null : s < 1 ? 'low' : s < 2 ? 'medium' : 'high';
      const calm = today.stress.byLevel.low >= today.stress.byLevel.medium + today.stress.byLevel.high;
      return mk({ label: t('tile.stress'), value: s === null ? F.DASH : F.oneDecimal(s), unit: lvl ? t(`stresslevel.${lvl}`) : undefined, usual: s === null ? t('stress.notenough') : calm ? t('tile.mostlycalm') : t('estimate'),
        spark: today.stress.windows.slice(-12).map((w) => w[1]), color: c['text.high'], route: '/body/stress', dir: null });
    }
    case 'momentum': {
      const m = today.momentum;
      return mk({ label: t('tile.momentum'), value: m ? F.whole(m.value) : F.DASH, usual: m ? t('usual', { x: F.whole(m.base) }) : t('tile.nodata'), spark: col((d) => (d.momentum ? d.momentum.value : null)), color: c.load, route: '/you/trends' });
    }
    case 'debt':
      return mk({ label: t('tile.debt'), value: F.durationShort(today.tonight.debt), usual: t('sleep.debt7'), spark: col((d) => d.tonight.debt), color: c.sleep, route: '/body/sleep', dir: null });
    case 'sleepscore':
      return mk({ label: t('tile.sleepscore'), value: F.whole(today.sleep?.score), usual: today.sleep ? t(`sleeplabel.${today.sleep.label}`) : t('tile.nodata'), spark: col((d) => d.sleep?.score ?? null), color: c.sleep, route: '/body/sleep', quietHides: true });
    case 'regularity':
      return mk({ label: t('tile.regularity'), value: F.whole(today.sri), usual: t('sleep.of100'), spark: col((d) => d.sri), color: c.sleep, route: '/body/sleep' });
    case 'needtonight':
      return mk({ label: t('tile.needtonight'), value: F.durationShort(today.tonight.need), usual: t('tonight.bedby') + ' ' + F.clockMin(today.tonight.bedMin), spark: col((d) => d.tonight.need), color: c.sleep, route: '/body/sleep', dir: null });
    case 'sleepinghr':
      return mk({ label: t('tile.sleepinghr'), value: F.whole(today.sleep?.sleepingHr), unit: t('unit.bpm'), usual: t('usual', { x: F.whole(avg(week.map((d) => d.sleep?.sleepingHr))) }), spark: col((d) => d.sleep?.sleepingHr ?? null), color: c.sleep, route: '/body/sleep' });
    case 'load':
      return mk({ label: t('tile.load'), value: F.load(today.load.value), usual: today.load.target ? F.target(today.load.target) : t('load.notarget'), spark: col((d) => (d.state === 'notworn' ? null : d.load.value)), color: c.load, route: '/move/load' });
    case 'vo2': {
      const v = [...days].reverse().find((d) => d.nightly.vo2 !== null)?.nightly.vo2 ?? null;
      return mk({ label: t('tile.vo2'), value: F.oneDecimal(v), usual: t('fitness.unit'), spark: col((d) => d.nightly.vo2), color: c.load, route: '/body/fitness', dir: null });
    }
    case 'energy':
      return mk({ label: t('tile.energy'), value: F.whole(today.energy?.now), usual: today.energy ? t('energy.started', { x: today.energy.start }) : t('energy.nosleep'), spark: (today.energy?.series ?? []).filter((_, i) => i % 4 === 0).map((p) => p[1]), color: c['text.high'], route: '/body/energy', dir: null, quietHides: true });
    case 'brisk':
      return mk({ label: t('tile.brisk'), value: F.whole(today.brisk), unit: t('unit.min'), usual: t('usual', { x: F.whole(avg(week.map((d) => d.brisk))) }), spark: col((d) => d.brisk), color: c.burn, route: '/move/goals' });
  }
}
