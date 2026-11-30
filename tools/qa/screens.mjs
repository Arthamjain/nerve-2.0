// Walks the web build with the demo and saves a phone-size screenshot of each screen.
// Usage: node tools/qa/screens.mjs [url] [outDir]
import { chromium } from 'playwright';
import fs from 'node:fs';
const url = process.argv[2] ?? 'http://localhost:3005';
const out = process.argv[3] ?? 'screens-out';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {});
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 300)}`); });
const shot = async (name) => { await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${name}.png` }); console.log('shot', name); };
const tapLabel = async (label, exact = false) => {
  const loc = page.locator(`[aria-label${exact ? '' : '^'}="${label}"]:visible`).last();
  await loc.click({ timeout: 8000 });
};
const back = async () => { await page.locator('[aria-label="Back"]:visible').last().click(); await page.waitForTimeout(500); };
const full = async (name) => { await page.waitForTimeout(900); await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true }); };
const scrollShots = async (name, n = 3) => {
  for (let i = 0; i < n; i++) {
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${name}-${i}.png` });
    await page.mouse.move(195, 500);
    await page.mouse.wheel(0, 700);
  }
  console.log('shots', name);
};
try {
  await page.goto(url, { waitUntil: 'networkidle' });
  await shot('00-welcome');
  await page.getByText('Try the demo').first().click();
  await page.waitForSelector('text=My metrics', { timeout: 180000 });
  await scrollShots('01-today', 4);
  await page.mouse.wheel(0, -4000);
  const go = async (label, name, n = 2) => { await tapLabel(label); await scrollShots(name, n); await back(); };
  await go('Readiness', '02-readiness', 3);
  await page.mouse.wheel(0, -4000);
  await go('Sleep', '03-sleep', 3);
  await page.mouse.wheel(0, -4000);
  await go('Load', '04-load', 3);
  await page.mouse.wheel(0, -4000);
  await tapLabel('Today\'s goals'); await scrollShots('05-goals', 2); await back();
  await page.mouse.wheel(0, -4000);
  await tapLabel('Edit'); await scrollShots('06-edit', 3); await page.getByText('Done').first().click(); await page.waitForTimeout(500);
  await tapLabel('Body', true); await shot('07-body');
  await tapLabel('Energy'); await scrollShots('08-energy', 2); await back();
  await tapLabel('Vitals'); await scrollShots('09-vitals', 3); await back();
  await tapLabel('Stress and Breathe'); await scrollShots('10-stress', 2); await back();
  await tapLabel('Cardio fitness'); await shot('11-fitness'); await back();
  await tapLabel('Move', true); await scrollShots('12-move', 3);
  await page.mouse.wheel(0, -4000);
  await tapLabel('Strength session'); await shot('13-session-pick'); await page.getByText('Upper').first().click(); await scrollShots('14-session', 2); await back();
  await tapLabel('You', true); await shot('15-you');
  await tapLabel('Seals'); await scrollShots('16-seals', 2); await back();
  await tapLabel('Trends'); await scrollShots('17-trends', 2); await back();
  await tapLabel('Journal'); await scrollShots('18-journal', 2); await back();
  await tapLabel('Year'); await shot('19-year'); await back();
  await tapLabel('Settings'); await scrollShots('20-settings', 3); await back();
  await tapLabel('Add', true); await shot('21-add');
} catch (e) {
  console.log('FAILED', e.message);
  await page.screenshot({ path: `${out}/zz-failure.png` });
}
fs.writeFileSync(`${out}/errors.txt`, errors.join('\n'));
console.log(`${errors.length} errors`);
await browser.close();
