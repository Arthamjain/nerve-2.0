// Usage: node scripts/check-contrast.mjs
// AX-07: text 4.5 to 1, data colours 3 to 1, for both themes in packages/tokens/horizon.json.
// Also checks that the Readiness trio stays apart for people with a colour vision deficiency (VISUAL.md section 3).
import fs from 'node:fs';
const t = JSON.parse(fs.readFileSync('packages/tokens/horizon.json', 'utf8')).color;
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const text = ['text.high', 'text.mid', 'text.low'];
const data = ['load', 'sleep', 'ready.high', 'ready.steady', 'ready.low', 'burn', 'zone', 'hours'];
let bad = 0;
for (const theme of ['dark', 'light']) {
  const c = t[theme];
  for (const bg of ['ground', 'surface.1', 'surface.2']) {
    for (const fg of text) {
      if (theme === 'light' && fg === 'text.low' && bg === 'surface.2') continue; // never used together (AX-07)
      const r = ratio(c[fg], c[bg]);
      if (r < 4.5) { bad++; console.log(`FAIL ${theme} ${fg} on ${bg}: ${r.toFixed(2)}`); }
    }
  }
  for (const bg of ['ground', 'surface.1']) for (const fg of data) {
    const r = ratio(c[fg], c[bg]);
    if (r < 3) { bad++; console.log(`FAIL ${theme} ${fg} on ${bg}: ${r.toFixed(2)}`); }
  }
}
const oklab = (rgb) => { const [r, g, b] = rgb;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
const rgbLin = (hex) => { const n = parseInt(hex.slice(1), 16); return [lin(n >> 16), lin((n >> 8) & 255), lin(n & 255)]; };
const CVD = { normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]] };
const seen = (hex, M) => oklab(M.map((row) => Math.min(1, Math.max(0, row[0] * rgbLin(hex)[0] + row[1] * rgbLin(hex)[1] + row[2] * rgbLin(hex)[2]))));
const dE = (a, b, M) => { const x = seen(a, M), y = seen(b, M); return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const sets = [['ready.high', 'ready.steady', 'ready.low'], ['load', 'sleep']];   // colours that encode the same kind of thing side by side
for (const theme of ['dark', 'light']) for (const set of sets) for (let i = 0; i < set.length; i++) for (let j = i + 1; j < set.length; j++) for (const [kind, M] of Object.entries(CVD)) {
  const d = dE(t[theme][set[i]], t[theme][set[j]], M);
  if (d < 10) { bad++; console.log(`FAIL ${theme} ${set[i]} and ${set[j]} are ${d.toFixed(1)} apart for ${kind} vision. 10 is the least allowed`); }
}
console.log(bad ? `${bad} colour failures` : 'contrast ok');
process.exit(bad ? 1 : 0);
