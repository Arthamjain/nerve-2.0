// Usage: node scripts/lint-strings.mjs
// Enforces spec/COPY.md sections 1 and 2 on apps/mobile/src/i18n/en.json and hi.json.
import fs from 'node:fs';
const dir = process.argv[2] ?? 'apps/mobile/src/i18n';
const flat = (o, p = '', out = {}) => { for (const [k, v] of Object.entries(o)) typeof v === 'object' && v ? flat(v, p + k + '.', out) : (out[p + k] = String(v)); return out; };
const en = flat(JSON.parse(fs.readFileSync(`${dir}/en.json`, 'utf8')));
const hi = flat(JSON.parse(fs.readFileSync(`${dir}/hi.json`, 'utf8')));
const banned = ['missed', 'failed', 'failure', 'lazy', 'guilt', 'shame', 'behind', 'you should', 'you must', "you haven't", "don't break", 'streak lost',
  'lost your', 'hurry', 'last chance', 'burn off', 'earn your', 'cheat', 'punish', 'normal', 'abnormal', 'diagnos', 'disease', 'cure', 'treat', 'because',
  'causes', 'caused', 'due to', 'leads to', 'coach', 'assistant', 'smart', 'oops', 'uh oh', 'sorry', 'please', 'remaining', 'over budget', 'junk', 'clean eating', 'good food', 'bad food'];
const problems = [];
for (const k of Object.keys(en)) if (!(k in hi)) problems.push(`hi.json lacks ${k}`);
for (const k of Object.keys(hi)) if (!(k in en)) problems.push(`en.json lacks ${k}`);
for (const [file, table] of [['en', en], ['hi', hi]]) for (const [k, v] of Object.entries(table)) {
  if (!v.trim()) problems.push(`${file} ${k}: empty`);
  if (k.startsWith('safety.')) continue;
  if (v.includes('!')) problems.push(`${file} ${k}: exclamation mark`);
  if (/\p{Extended_Pictographic}/u.test(v)) problems.push(`${file} ${k}: emoji`);
  if (file !== 'en') continue;
  const low = v.toLowerCase();
  for (const w of banned) if (new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(low)) problems.push(`en ${k}: "${w}"`);
  if (/only \S+ left/.test(low)) problems.push(`en ${k}: scarcity wording`);
  if (!k.startsWith('models.') && /(^|[^A-Za-z])AI([^A-Za-z]|$)/.test(v)) problems.push(`en ${k}: "AI" outside models.`);
  const vars = (s) => (s.match(/\{[a-z0-9_]+\}/gi) ?? []).sort().join();
  if (k in hi && vars(v) !== vars(hi[k])) problems.push(`${k}: placeholders differ between en and hi`);
}
problems.forEach((p) => console.log(p));
console.log(problems.length ? `${problems.length} string problems` : `strings ok, ${Object.keys(en).length} keys`);
process.exit(problems.length ? 1 : 0);
