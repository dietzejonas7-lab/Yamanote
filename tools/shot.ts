/**
 * Visual check: renders the production build headless at low resolution and
 * saves one screenshot per track position into shots/.
 *
 *   npm run build && npm run shot          # fixed set: every stop, approaches, midway
 *   npm run shot -- --landscape            # the same in landscape (--both: both)
 *   npm run shot -- 1505 2740              # chosen positions (metres along s)
 *   npm run shot -- --no-hud               # without the HTML overlay (cab and world only)
 *   npm run shot -- --outside              # outside view of the train (file name -outside)
 *   npm run shot -- --outside --rear --flowers   # the rear end, its LED showing the flower
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RouteData } from '../src/world/routeData.ts';
import { stopPositionS } from '../src/world/stopPositions.ts';
import { loadPlaywright, WEBGL_ARGS } from './lib/playwright.ts';
import { startPreview } from './lib/previewServer.ts';

const PORTRAIT = { width: 360, height: 780 }; // phone, CSS pixels
const LANDSCAPE = { width: PORTRAIT.height, height: PORTRAIT.width };
const ROUTE_FILE = 'data/processed/route-tokyo-akihabara.json';
/** Approach shots this far before each stop. */
const APPROACH_M = 150;
const OUT_DIR = resolve('shots');

interface Shot {
  name: string;
  s: number;
}

/** Each stop, its approach, and the middle between two stops. */
function fixedSet(): Shot[] {
  const route = JSON.parse(readFileSync(ROUTE_FILE, 'utf8')) as RouteData;
  const shots: Shot[] = [];
  route.stations.forEach((st, i) => {
    const s = stopPositionS(st, route.platforms);
    const id = st.id.toLowerCase();
    if (i > 0) {
      const prev = route.stations[i - 1]!;
      const sPrev = stopPositionS(prev, route.platforms);
      shots.push({ name: `${prev.id.toLowerCase()}-${id}`, s: (sPrev + s) / 2 });
      shots.push({ name: `${id}-approach`, s: s - APPROACH_M });
    }
    shots.push({ name: `${id}-stop`, s });
  });
  return shots;
}

const args = process.argv.slice(2);
const both = args.includes('--both');
const viewports = both
  ? [PORTRAIT, LANDSCAPE]
  : args.includes('--landscape')
    ? [LANDSCAPE]
    : [PORTRAIT];
const chosen: Shot[] = args
  .filter((a) => !a.startsWith('--'))
  .map(Number)
  .filter((n) => Number.isFinite(n) && n >= 0)
  .map((s) => ({ name: `s${String(Math.round(s)).padStart(5, '0')}`, s }));
const shots = chosen.length > 0 ? chosen : fixedSet();
const noHud = args.includes('--no-hud');
const outside = args.includes('--outside');
const flags = ['rear', 'flowers'].filter((f) => args.includes(`--${f}`));

mkdirSync(OUT_DIR, { recursive: true });
const server = await startPreview();
const baseUrl = server.baseUrl;

const browser = await loadPlaywright().chromium.launch({ args: WEBGL_ARGS });
try {
  for (const viewport of viewports) {
    const suffix = viewport === LANDSCAPE ? '-landscape' : '';
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('page error:', e.message));
    for (const { name, s } of shots) {
      await page.goto(`${baseUrl}?shot${outside ? '&outside' : ''}${flags.map((f) => `&${f}`).join('')}&s=${s.toFixed(2)}`);
      await page.waitForFunction('window.__yamanoteReady === true', undefined, { timeout: 30_000 });
      if (noHud) {
        await page.evaluate((id) => {
          const hud = document.getElementById(id);
          if (hud) hud.style.display = 'none';
        }, 'hud');
      }
      const file = resolve(OUT_DIR, `${name}${outside ? '-outside' : ''}${flags.map((f) => `-${f}`).join('')}${noHud ? '-nohud' : ''}${suffix}.png`);
      await page.screenshot({ path: file });
      console.log(`shot ${name} (s=${s.toFixed(1)}) → ${file}`);
    }
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
