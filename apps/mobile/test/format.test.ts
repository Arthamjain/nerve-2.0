// T-003: one test per number format row (COPY section 3), with the table's examples.
import { describe, expect, it } from 'vitest';
import * as F from '../src/format';
import { t, tn, setLang } from '../src/i18n';

describe('formats', () => {
  it('NF-01 whole numbers and percent', () => { expect(F.whole(76.4)).toBe('76'); expect(F.pct(88)).toBe('88%'); });
  it('NF-02 Load has one decimal', () => { expect(F.load(8.2)).toBe('8.2'); expect(F.load(12)).toBe('12.0'); });
  it('NF-03 Load target', () => { expect(F.target({ low: 11, high: 14 })).toBe('Target 11 to 14'); });
  it('NF-04 counts are grouped', () => { expect(F.count(8412)).toBe('8,412'); });
  it('NF-05 durations of an hour or more', () => { expect(F.duration(425)).toBe('7 h 05 min'); });
  it('NF-06 durations under an hour', () => { expect(F.duration(42)).toBe('42 min'); });
  it('NF-07 countdown', () => { expect(F.countdown(200)).toBe('in 3 h 20 min'); });
  it('NF-08 clock time', () => { expect(F.clockMin(9 * 60 + 14)).toBe('9:14 am'); expect(F.clockMin(23 * 60 + 15)).toBe('11:15 pm'); });
  it('NF-11 heart and breathing', () => { expect(F.bpm(56)).toBe('56 bpm'); expect(F.ms(48)).toBe('48 ms'); expect(F.breaths(14.8)).toBe('14.8 /min'); });
  it('NF-12 temperature deviation', () => { expect(F.tempDev(0.3)).toBe('+0.3 °C'); });
  it('NF-13 distance', () => { expect(F.km(3900)).toBe('3.9 km'); });
  it('NF-15 energy', () => { expect(F.kcal(412)).toBe('412 kcal'); });
  it('NF-18 missing value is a dash', () => { expect(F.whole(null)).toBe('–'); });
  it('NF-19 caps', () => { expect(F.pct(1500)).toBe('999%'); expect(F.load(25)).toBe('21.0'); });
  it('NF-20 plurals come from the table', () => { expect(tn('fmt.nights', 1)).toBe('1 night'); expect(tn('fmt.nights', 3)).toBe('3 nights'); });
  it('Hindi keeps the values', () => { setLang('hi'); expect(t('goal.done', { goal: 'Zone', value: '30 min' })).toContain('Zone'); setLang('en'); });
});
