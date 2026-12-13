/**
 * Shrinks reference photos to at most 640 px (long side) so that they can be
 * looked at cheaply. Originals stay untouched; thumbnails go to a `thumbs/`
 * folder next to them (git-ignored) and are only rebuilt when the original
 * is newer.
 *
 *   npm run thumbs            # all of reference/
 *   npm run thumbs -- tokyo   # only reference/tokyo
 */
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { loadPlaywright } from './lib/playwright.ts';

const MAX_SIDE_PX = 640;
const JPEG_QUALITY = 0.82;
const MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function findImages(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'thumbs') out.push(...findImages(path));
    } else if (MIME[extname(entry.name).toLowerCase()]) {
      out.push(path);
    }
  }
  return out;
}

function thumbPath(src: string): string {
  return join(dirname(src), 'thumbs', `${basename(src, extname(src))}.jpg`);
}

const root = resolve('reference', process.argv[2] ?? '');
const todo = findImages(root).filter((src) => {
  try {
    return statSync(thumbPath(src)).mtimeMs < statSync(src).mtimeMs;
  } catch {
    return true;
  }
});
console.log(`reference images: ${findImages(root).length}, to (re)build: ${todo.length}`);

if (todo.length > 0) {
  const browser = await loadPlaywright().chromium.launch();
  try {
    const page = await browser.newPage();
    for (const src of todo) {
      const mime = MIME[extname(src).toLowerCase()] ?? 'image/jpeg';
      const dataUrl = `data:${mime};base64,${readFileSync(src).toString('base64')}`;
      const out = await page.evaluate(
        async ({ url, maxSide, quality }) => {
          const img = new Image();
          img.src = url;
          await img.decode();
          const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.naturalWidth * scale);
          canvas.height = Math.round(img.naturalHeight * scale);
          canvas.getContext('2d')?.drawImage(img, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', quality);
        },
        { url: dataUrl, maxSide: MAX_SIDE_PX, quality: JPEG_QUALITY },
      );
      const target = thumbPath(src);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, Buffer.from(out.split(',')[1] ?? '', 'base64'));
      console.log(`thumb → ${target}`);
    }
  } finally {
    await browser.close();
  }
}
