// Usage: node scripts/lint-tokens.mjs [root]
// Fails on a hard-coded colour, type size, duration or visible string in app source,
// and on React state inside canvas components (PARAMS_MOTION MB-01).
import fs from 'node:fs';
import path from 'node:path';
const root = process.argv[2] ?? 'apps/mobile/src';
const skip = /(\.test\.|\.spec\.|__tests__|[\\/]dev[\\/]|[\\/]i18n[\\/]|\.d\.ts$)/;
const rules = [
  [/#[0-9a-fA-F]{3,8}\b/, 'colour literal'],
  [/\brgba?\(/, 'colour literal'],
  [/\b(fontSize|lineHeight|letterSpacing)\s*:\s*\d/, 'type size literal'],
  [/\bfontFamily\s*:\s*['"]/, 'font name literal'],
  [/\bduration\s*:\s*\d/, 'duration literal'],
  [/\b(borderRadius|padding\w*|margin\w*|gap)\s*:\s*\d/, 'spacing literal'],
  [/>\s*[A-Za-z][A-Za-z ,.'-]{2,}\s*</, 'visible string in JSX'],
  [/\b(title|label|placeholder|accessibilityLabel)=["'][A-Za-z]/, 'visible string in a prop'],
];
const problems = [];
const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
  const p = path.join(d, e.name);
  if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p); continue; }
  if (!/\.(ts|tsx)$/.test(e.name) || skip.test(p)) continue;
  const canvas = /[\\/]components[\\/]canvas[\\/]/.test(p);
  fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
    if (/^\s*(\/\/|\*)/.test(line) || line.includes('lint-tokens-ok')) return;
    for (const [re, name] of rules) if (re.test(line)) problems.push(`${p}:${i + 1} ${name}`);
    if (canvas && /\buseState\s*\(|\bsetState\s*\(/.test(line)) problems.push(`${p}:${i + 1} React state in a canvas component`);
  });
} };
if (fs.existsSync(root)) walk(root);
problems.forEach((p) => console.log(p));
console.log(problems.length ? `${problems.length} token problems` : 'tokens ok');
process.exit(problems.length ? 1 : 0);
