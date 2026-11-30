// Usage: node scripts/check-vectors.mjs
// Fails when packages/engine/test/vectors.json no longer holds the cases it shipped with.
// The hash is of JSON.stringify(JSON.parse(file)), so whitespace does not matter.
import fs from 'node:fs';
import crypto from 'node:crypto';
const EXPECTED = '478f8b9c7e9a6c354251332ca789b666381173ec2424129347d28b6f0b125f2e';
const text = fs.readFileSync('packages/engine/test/vectors.json', 'utf8');
const data = JSON.parse(text);
const hash = crypto.createHash('sha256').update(JSON.stringify(data)).digest('hex');
if (hash !== EXPECTED) { console.error(`vectors.json changed.\n expected ${EXPECTED}\n found    ${hash}\nRestore the file. Fix the engine, never the expectations.`); process.exit(1); }
console.log(`vectors.json ok, ${data.cases.length} cases`);
