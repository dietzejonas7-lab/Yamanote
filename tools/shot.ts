/**
 * Visual check: renders the production build headless at low resolution and
 * saves one screenshot per track position into shots/.
 *
 *   npm run build && npm run shot -- 1505 2740
 *   npm run shot -- --landscape 1505
 *
 * Positions are metres along s (default: the first station).
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { loadPlaywright, WEBGL_ARGS } from './lib/playwright.ts';

const PORTRAIT = { width: 360, height: 780 }; // phone, CSS pixels
const landscape = process.argv.includes('--landscape');
const VIEWPORT = landscape ? { width: PORTRAIT.height, height: PORTRAIT.width } : PORTRAIT;
const OUT_DIR = resolve('shots');

const positions: (number | undefined)[] = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'))
  .map(Number)
  .filter((n) => Number.isFinite(n) && n >= 0);
if (positions.length === 0) positions.push(undefined);

mkdirSync(OUT_DIR, { recursive: true });
const server = await preview({ preview: { port: 4173, strictPort: false }, logLevel: 'warn' });
const baseUrl = server.resolvedUrls?.local[0];
if (!baseUrl) throw new Error('vite preview did not report a URL (did you run npm run build?)');

const browser = await loadPlaywright().chromium.launch({ args: WEBGL_ARGS });
try {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  for (const s of positions) {
    await page.goto(`${baseUrl}?shot${s === undefined ? '' : `&s=${s}`}`);
    await page.waitForFunction('window.__yamanoteReady === true', undefined, { timeout: 30_000 });
    const name = s === undefined ? 'start' : `s${String(Math.round(s)).padStart(5, '0')}`;
    const file = resolve(OUT_DIR, `${name}${landscape ? '-landscape' : ''}.png`);
    await page.screenshot({ path: file });
    console.log(`shot s=${s} → ${file}`);
  }
} finally {
  await browser.close();
  await server.close();
}
