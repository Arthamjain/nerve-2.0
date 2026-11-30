// Stop hook. Blocks the end of a turn while the tree has uncommitted source changes that fail `npm run check`.
// Exit 2 sends the message on stderr back to Claude. It never blocks twice in a row.
import { execSync } from 'node:child_process';
let input = {};
try { input = JSON.parse(await new Promise((r) => { let s = ''; process.stdin.on('data', (c) => (s += c)); process.stdin.on('end', () => r(s || '{}')); })); } catch {}
if (input.stop_hook_active) process.exit(0);
let dirty = '';
try { dirty = execSync('git status --porcelain -- apps packages scripts', { encoding: 'utf8' }); } catch { process.exit(0); }
if (!dirty.trim()) process.exit(0);
try { execSync('npm run check --silent', { stdio: 'pipe', encoding: 'utf8', timeout: 540000 }); process.exit(0); }
catch (e) {
  const out = `${e.stdout ?? ''}\n${e.stderr ?? ''}`.trim().split('\n').slice(-40).join('\n');
  console.error(`npm run check fails with uncommitted changes. Fix the cause, then commit.\n${out}`);
  process.exit(2);
}
