/**
 * Visual check of the generated train model: renders viewer.html of the
 * production build headless and saves screenshots to shots/.
 *
 *   npm run model && npm run build && npm run shot:model [-- kuha|saha|moha|kuha234|set|cab]
 *
 * One view per button, phone portrait. For comparisons with photos a free
 * camera (model metres, see viewer.html?cam=) renders one landscape shot
 * without the buttons:
 *
 *   npm run shot:model -- kuha --cam 2.6,2.5,14.2,0,2.55,9.8,26
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUBJECTS } from '../src/viewer/subjects.ts';
import { VIEWS } from '../src/viewer/views.ts';
import { loadPlaywright, WEBGL_ARGS } from './lib/playwright.ts';
import { startPreview } from './lib/previewServer.ts';

const VIEWPORT = { width: 360, height: 780 }; // phone portrait, CSS pixels
const CAM_VIEWPORT = { width: 900, height: 600 };
const OUT_DIR = resolve('shots');

const args = process.argv.slice(2);
const camAt = args.indexOf('--cam');
const cam = camAt >= 0 ? args[camAt + 1] : undefined;
const only = args.find((a, i) => !a.startsWith('--') && (camAt < 0 || i !== camAt + 1));

mkdirSync(OUT_DIR, { recursive: true });
const server = await startPreview();
const browser = await loadPlaywright().chromium.launch({ args: WEBGL_ARGS });
try {
  const page = await browser.newPage({ viewport: cam ? CAM_VIEWPORT : VIEWPORT, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.error('page error:', e.message));
  for (const [car] of SUBJECTS) {
    if (only && only !== car) continue;
    for (const [view] of cam ? [['cam']] : VIEWS) {
      const query = cam ? `cam=${cam}` : `view=${view}`;
      await page.goto(`${server.baseUrl}viewer.html?shot&car=${car}&${query}`);
      await page.waitForFunction('window.__yamanoteReady === true', undefined, { timeout: 30_000 });
      if (cam) {
        await page.evaluate((id) => {
          const ui = document.getElementById(id);
          if (ui) ui.style.display = 'none';
        }, 'viewer-ui');
      }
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
