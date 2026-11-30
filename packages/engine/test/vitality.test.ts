import { describe, expect, it } from 'vitest';
import { vitalityParts, vo2Reference } from '../src/scores';

describe('vitalityParts', () => {
  it('equals age at every reference', () => {
    const r = vitalityParts(30, 'male', { vo2: vo2Reference(30, 'male'), rhr: 60, sleepMin: 480 })!;
    expect(r.age).toBeCloseTo(30, 6);
  });
  it('one MET fitter is about 0.8 years younger', () => {
    const r = vitalityParts(30, 'male', { vo2: vo2Reference(30, 'male') + 3.5, rhr: null, sleepMin: null })!;
    expect(r.age).toBeCloseTo(29.196, 3);
  });
  it('short sleep and a higher resting rate add years', () => {
    const r = vitalityParts(30, 'none', { vo2: null, rhr: 70, sleepMin: 380 })!;
    expect(r.age).toBeCloseTo(31.151, 3);
  });
  it('is null with no inputs', () => {
    expect(vitalityParts(30, 'male', { vo2: null, rhr: null, sleepMin: null })).toBeNull();
  });
});
