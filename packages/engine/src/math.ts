// Shared arithmetic (PARAMS_ENGINE section 1). Pure, deterministic.
import { EPS } from './constants';

/** EN-03: half away from zero, with a guard for binary error. The only rounding in the engine. */
export function rhu(x: number, step = 1): number {
  const q = x / step;
  const r = Math.floor(Math.abs(q) + 0.5 + EPS) * (q >= 0 ? 1 : -1) * step;
  return r === 0 ? 0 : r; // no negative zero
}

/** Round to one decimal through rhu (Load, temperatures). */
export const rhu1 = (x: number) => rhu(x * 10) / 10;

export const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function median(v: readonly number[]): number {
  const s = [...v].sort((a, b) => a - b);
  const n = s.length;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
}

/** Spread = 1.4826 × median absolute deviation (EN-11). */
export function spread(v: readonly number[]): number {
  const m = median(v);
  return 1.4826 * median(v.map((x) => Math.abs(x - m)));
}

/** Linear interpolation between closest ranks (type 7). */
export function percentile(v: readonly number[], p: number): number {
  const s = [...v].sort((a, b) => a - b);
  const k = (s.length - 1) * p;
  const f = Math.floor(k);
  const c = Math.min(f + 1, s.length - 1);
  return s[f] + (s[c] - s[f]) * (k - f);
}

export const mean = (v: readonly number[]) => v.reduce((a, b) => a + b, 0) / v.length;
export const sum = (v: readonly number[]) => v.reduce((a, b) => a + b, 0);

/** Standard normal CDF. W. J. Cody's rational approximation of erfc, accurate to ~1e-15. */
export function phi(x: number): number {
  return 0.5 * erfc(-x / Math.SQRT2);
}

function erfc(x: number): number {
  const z = Math.abs(x);
  let r: number;
  if (z < 0.5) {
    r = 1 - erfSmall(z);
  } else if (z < 4) {
    const p = [3.004592610201616005e2, 4.519189537118729422e2, 3.393208167343436870e2, 1.529892850469404039e2, 4.316222722205673530e1, 7.211758250883093659, 5.641955174789739711e-1, -1.368648573827167067e-7];
    const q = [3.004592609569832933e2, 7.909509253278980272e2, 9.313540948506096211e2, 6.389802644656311665e2, 2.775854447439876434e2, 7.700015293522947295e1, 1.278272731962942351e1, 1];
    let num = 0;
    let den = 0;
    for (let i = p.length - 1; i >= 0; i--) {
      num = num * z + p[i];
      den = den * z + q[i];
    }
    r = Math.exp(-z * z) * (num / den);
  } else {
    const p = [-2.99610707703542174e-3, -4.94730910623250734e-2, -2.26956593539686930e-1, -2.78661308609647788e-1, -2.23192459734184686e-2];
    const q = [1.06209230528467918e-2, 1.91308926107829841e-1, 1.05167510706793207, 1.98733201817135256, 1];
    const zi = 1 / (z * z);
    let num = 0;
    let den = 0;
    for (let i = p.length - 1; i >= 0; i--) {
      num = num * zi + p[i];
      den = den * zi + q[i];
    }
    r = (Math.exp(-z * z) / z) * (1 / Math.sqrt(Math.PI) + zi * (num / den));
  }
  return x < 0 ? 2 - r : r;
}

function erfSmall(z: number): number {
  const p = [3.16112374387056560, 1.13864154151050156e2, 3.77485237685302021e2, 3.20937758913846947e3, 1.85777706184603153e-1];
  const q = [2.36012909523441209e1, 2.44024637934444173e2, 1.28261652607737228e3, 2.84423683343917062e3];
  const zz = z * z;
  let num = p[4] * zz;
  let den = zz;
  for (let i = 0; i < 3; i++) {
    num = (num + p[i]) * zz;
    den = (den + q[i]) * zz;
  }
  return (z * (num + p[3])) / (den + q[3]);
}

/** Exponentially weighted average, seeded with the first value. */
export function ewma(series: readonly number[], lambda: number): number {
  let v = series[0];
  for (let i = 1; i < series.length; i++) v = lambda * series[i] + (1 - lambda) * v;
  return v;
}

/** EN-09: the only source of randomness. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Two-sided permutation test. Pool = a then b; the pool is not reset between shuffles. */
export function permutationP(a: readonly number[], b: readonly number[], seed: number, stat: (v: readonly number[]) => number, shuffles = 10000): number {
  const obs = Math.abs(stat(a) - stat(b));
  const pool = [...a, ...b];
  const n = a.length;
  const rnd = mulberry32(seed);
  let hits = 0;
  for (let s = 0; s < shuffles; s++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const t = pool[i];
      pool[i] = pool[j];
      pool[j] = t;
    }
    if (Math.abs(stat(pool.slice(0, n)) - stat(pool.slice(n))) >= obs - 1e-12) hits++;
  }
  return (hits + 1) / (shuffles + 1);
}

/** Integer yyyymmdd for a civil date key, the permutation seed (EN-09). */
export const dateSeed = (date: string) => Number(date.replace(/-/g, ''));

export const isFiniteNumber = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
