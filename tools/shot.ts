/**
 * Visual check: renders the production build headless at low resolution and
 * saves one screenshot per track position into shots/.
 *
 *   npm run build && npm run shot -- 0 250 500
 *
 * Positions are metres along s (default: 0).
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { loadPlaywright, WEBGL_ARGS } from './lib/playwright.ts';

const VIEWPORT = { width: 360, height: 780 }; // portrait phone, CSS pixels
const OUT_DIR = resolve('shots');

const positions = process.argv.slice(2).map(Number).filter((n) => Number.isFinite(n) && n >= 0);
if (positions.length === 0) positions.push(0);

mkdirSync(OUT_DIR, { recursive: true });
const server = await preview({ preview: { port: 4173, strictPort: false }, logLevel: 'warn' });
const baseUrl = server.resolvedUrls?.local[0];
if (!baseUrl) throw new Error('vite preview did not report a URL (did you run npm run build?)');

const browser = await loadPlaywright().chromium.launch({ args: WEBGL_ARGS });
try {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  for (const s of positions) {
    await page.goto(`${baseUrl}?shot&s=${s}`);
    await page.waitForFunction('window.__yamanoteReady === true', undefined, { timeout: 30_000 });
    const file = resolve(OUT_DIR, `s${String(Math.round(s)).padStart(5, '0')}.png`);
    await page.screenshot({ path: file });
    console.log(`shot s=${s} → ${file}`);
  }
} finally {
  await browser.close();
  await server.close();
}
