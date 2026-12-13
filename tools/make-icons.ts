/**
 * Renders the PWA icons (own design: a loop ring in Yamanote yellow-green)
 * from an inline SVG into public/icons/. Run only when the icon changes:
 *
 *   npm run icons
 */
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadPlaywright } from './lib/playwright.ts';

const LINE_GREEN = '#9acd32';
const BACKGROUND = '#111a14';

// The ring stays inside the 80 % safe zone so the icon also works as "maskable".
function svg(size: number): string {
  const c = size / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <rect width="${size}" height="${size}" fill="${BACKGROUND}"/>
    <circle cx="${c}" cy="${c}" r="${size * 0.26}" fill="none" stroke="${LINE_GREEN}" stroke-width="${size * 0.07}"/>
    <circle cx="${c}" cy="${c - size * 0.26}" r="${size * 0.06}" fill="#ffffff"/>
  </svg>`;
}

const outDir = resolve('public/icons');
mkdirSync(outDir, { recursive: true });
const browser = await loadPlaywright().chromium.launch();
try {
  for (const size of [192, 512]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0">${svg(size)}</body></html>`);
    const file = resolve(outDir, `icon-${size}.png`);
    await page.screenshot({ path: file });
    console.log(`icon → ${file}`);
  }
} finally {
  await browser.close();
}
