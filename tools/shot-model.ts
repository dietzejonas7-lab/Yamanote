/**
 * Visual check of the generated train model: renders viewer.html of the
 * production build headless and saves one screenshot per view to shots/.
 *
 *   npm run model && npm run build && npm run shot:model [-- kuha|moha|pair]
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUBJECTS } from '../src/viewer/subjects.ts';
import { VIEWS } from '../src/viewer/views.ts';
import { loadPlaywright, WEBGL_ARGS } from './lib/playwright.ts';
import { startPreview } from './lib/previewServer.ts';

const VIEWPORT = { width: 360, height: 780 }; // phone portrait, CSS pixels
const OUT_DIR = resolve('shots');

mkdirSync(OUT_DIR, { recursive: true });
const server = await startPreview();
const browser = await loadPlaywright().chromium.launch({ args: WEBGL_ARGS });
try {
  const page = await browser.newPage({ viewport: VIEWPORT, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  const only = process.argv[2];
  for (const [car] of SUBJECTS) {
    if (only && only !== car) continue;
    for (const [view] of VIEWS) {
      await page.goto(`${server.baseUrl}viewer.html?shot&car=${car}&view=${view}`);
      await page.waitForFunction('window.__yamanoteReady === true', undefined, { timeout: 30_000 });
      const file = resolve(OUT_DIR, `model-${car}-${view}.png`);
      await page.screenshot({ path: file });
      console.log(`shot model ${car} ${view} → ${file}`);
    }
  }
  await page.close();
} finally {
  await browser.close();
  await server.close();
}
