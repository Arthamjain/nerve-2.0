// Usage: node scripts/check-flows.mjs [path/to/FLOWS.md]
// Parses every Mermaid chart in the file and lints its structure.
// Exit 0 when all charts parse and have no dead end, one-exit decision or unreachable step.
// Writes docs/flows-index.json: for each flow ID, its title and its end states.
import fs from 'node:fs';
import { JSDOM } from 'jsdom';

const file = process.argv[2] ?? 'spec/FLOWS.md';
const md = fs.readFileSync(file, 'utf8');
const dom = new JSDOM('<!DOCTYPE html><body></body>');
globalThis.window = dom.window;
globalThis.document = dom.window.document;
try { Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true }); } catch {}
const mermaid = (await import('mermaid')).default;
mermaid.initialize({ startOnLoad: false });

const charts = [];
let heading = '';
const lines = md.split('\n');
for (let i = 0; i < lines.length; i++) {
  const h = lines[i].match(/^#{2,3}\s+(.*)$/);
  if (h) heading = h[1].trim();
  if (lines[i].trim() === '```mermaid') {
    const body = [];
    for (i++; i < lines.length && lines[i].trim() !== '```'; i++) body.push(lines[i]);
    charts.push({ heading, src: body.join('\n') });
  }
}

const token = /^([A-Za-z0-9_]+)(\(\[".*?"\]\)|\[".*?"\]|\{".*?"\})?$/;
function lint(src) {
  const shape = {}, out = {}, inn = {}, label = {}, issues = [];
  for (const raw of src.split('\n').slice(1)) {
    const line = raw.trim();
    if (!line) continue;
    const segs = line.split(/\s*--\s*(?:"[^"]*"|[^->"]+?)\s*-->\s*|\s*-->\s*/);
    const ids = [];
    for (const s of segs) {
      const m = s.trim().match(token);
      if (!m) { issues.push('unparsed: ' + s.slice(0, 50)); continue; }
      const [, id, sh] = m;
      ids.push(id); out[id] ??= 0; inn[id] ??= 0;
      if (sh) { shape[id] = sh.startsWith('([') ? 'T' : sh.startsWith('{') ? 'D' : 'R'; label[id] = sh.replace(/^[(\[{"]+|[)\]}"]+$/g, ''); }
    }
    for (let k = 0; k + 1 < ids.length; k++) { out[ids[k]]++; inn[ids[k + 1]]++; }
  }
  for (const id of Object.keys(out)) {
    const s = shape[id];
    if (!s) issues.push(`${id}: no label`);
    if (s === 'D' && out[id] < 2) issues.push(`${id}: decision with ${out[id]} exit`);
    if (s === 'R' && out[id] === 0) issues.push(`${id}: box is a dead end`);
    if (s === 'T' && out[id] > 0 && inn[id] > 0) issues.push(`${id}: terminal has exits`);
    if (inn[id] === 0 && s !== 'T') issues.push(`${id}: unreachable`);
  }
  const ends = Object.keys(out).filter((id) => shape[id] === 'T' && out[id] === 0).map((id) => label[id]);
  return { issues, ends };
}

let problems = 0;
const index = {};
for (const c of charts) {
  const id = (c.heading.match(/^([A-Z]\d{1,2})\./) ?? [])[1] ?? c.heading;
  try { await mermaid.parse(c.src); } catch (e) { problems++; console.log(`PARSE ${id}: ${String(e.message ?? e).split('\n')[0]}`); continue; }
  const { issues, ends } = lint(c.src);
  if (issues.length) { problems++; console.log(`LINT  ${id}: ${issues.join(' ; ')}`); }
  index[id] = { title: c.heading, ends };
}
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/flows-index.json', JSON.stringify(index, null, 1));
console.log(`${charts.length} charts, ${problems} problems`);
process.exit(problems ? 1 : 0);
