// Usage: node scripts/check-clean.mjs
// Fails on leftovers: TODO, FIXME, placeholder text, skipped or focused tests.
import fs from 'node:fs';
import path from 'node:path';
const roots = ['apps', 'packages'];
const bad = [/\bTODO\b/, /\bFIXME\b/, /lorem ipsum/i, /\b(it|test|describe)\.(skip|only)\(/, /\bxit\(|\bxdescribe\(/, /@ts-ignore/, /eslint-disable(?!-next-line)/];
const problems = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  const p = path.join(d, e.name);
  if (e.isDirectory()) { if (!['node_modules', '.expo', 'android', 'ios', 'dist', 'fixtures'].includes(e.name)) walk(p); continue; }
  if (!/\.(ts|tsx|js|mjs|json)$/.test(e.name)) continue;
  fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => { for (const re of bad) if (re.test(line)) problems.push(`${p}:${i + 1} ${re}`); });
} };
roots.filter((r) => fs.existsSync(r)).forEach(walk);
problems.forEach((p) => console.log(p));
console.log(problems.length ? `${problems.length} leftovers` : 'clean');
process.exit(problems.length ? 1 : 0);
