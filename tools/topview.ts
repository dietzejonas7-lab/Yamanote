/**
 * Debug top view for checking the track data against reality:
 * all OSM tracks (coloured by line), platforms (ours in yellow), our
 * centreline with s ticks and the stops; one overview plus one image per
 * station with a cross-section (track order left → right in travel direction).
 *
 *   npm run build-world && npm run topview   → shots/topview-*.png
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { enuToWorld } from '../src/geo/enu.ts';
import { projection } from '../src/geo/project.ts';
import type { RouteData } from '../src/world/routeData.ts';
import { CORRIDOR_ID, RAW_OSM_FILE } from './lib/corridor.ts';
import { crossSection, type LineFeature } from './lib/crossSection.ts';
import { cumulativeLengths, type P2 } from './lib/geom.ts';
import { indexElements, loadOverpassFile } from './lib/osm.ts';
import { collectPlatforms } from './lib/platforms.ts';
import { loadPlaywright } from './lib/playwright.ts';
import { renderTopview, type RailLine, type View } from './lib/topviewSvg.ts';

const route = JSON.parse(readFileSync(`data/processed/route-${CORRIDOR_ID}.json`, 'utf8')) as RouteData;
const idx = indexElements(loadOverpassFile(RAW_OSM_FILE).elements);
const toP2 = (id: number): P2 | undefined => {
  const n = idx.nodes.get(id);
  return n ? enuToWorld(projection.forward(n)) : undefined;
};

const rails: RailLine[] = [...idx.ways.values()]
  .filter((w) => w.tags?.railway === 'rail')
  .map((w) => ({
    id: w.id,
    name: w.tags?.name ?? '(no name)',
    trackRef: w.tags?.['railway:track_ref'],
    layer: Number(w.tags?.layer ?? 0),
    points: w.nodes.map(toP2).filter((p): p is P2 => p !== undefined),
  }));
const platforms = collectPlatforms(idx, toP2).map((p) => ({
  key: p.key,
  ref: p.tags.ref,
  layer: Number(p.tags.layer ?? 0),
  closed: p.closed,
  points: p.points,
}));
const ourPlatforms = new Set(route.stations.map((s) => s.platform).filter((k): k is string => !!k));

const track: P2[] = route.x.map((x, i) => ({ x, z: route.z[i]! }));
const cum = cumulativeLengths(track);
const features: LineFeature[] = [
  ...rails.map((r) => ({
    label: `${r.name}${r.trackRef ? ` [${r.trackRef}]` : ''}${r.layer !== 1 && r.layer !== 2 ? ` (layer ${r.layer})` : ''}`,
    points: r.points,
  })),
  ...platforms.map((p) => ({ label: `Bahnsteig ${p.ref ?? '?'}${p.layer >= 3 ? ` (layer ${p.layer})` : ''}`, points: p.points, closed: p.closed })),
];

const xs = route.x;
const zs = route.z;
const views: View[] = [
  {
    file: 'topview-overview',
    title: `Innenring ${route.length.toFixed(0)} m (rot), OSM ${route.source.osmBase?.slice(0, 10)}`,
    center: { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: (Math.min(...zs) + Math.max(...zs)) / 2 },
    widthM: Math.max(...xs) - Math.min(...xs) + 400,
    heightM: Math.max(...zs) - Math.min(...zs) + 300,
    pxPerM: 0.35,
  },
];
for (const st of route.stations) {
  const plat = route.platforms.find((p) => p.osm === st.platform);
  const sMid = plat ? (plat.s0 + plat.s1) / 2 : st.stopS;
  const i = Math.round(sMid / route.stepM);
  const section = crossSection(track, cum, st.stopS, features, 35);
  const notes = [
    `Querschnitt am Halt (s=${st.stopS.toFixed(0)}), links → rechts in Fahrtrichtung:`,
    ...section.map((c) => `${c.offset >= 0 ? '+' : ''}${c.offset.toFixed(1)} m  ${c.label}`),
  ];
  console.log(`\n${st.id} ${st.nameEn}\n  ${notes.join('\n  ')}`);
  views.push({
    file: `topview-${st.id}`,
    title: `${st.id} ${st.nameEn} ${st.nameJa} – Gleis ${st.track}, Bahnsteig gelb`,
    center: { x: xs[i]!, z: zs[i]! },
    widthM: 240,
    heightM: 520,
    pxPerM: 3,
    notes,
  });
}

mkdirSync('shots', { recursive: true });
const browser = await loadPlaywright().chromium.launch();
try {
  for (const v of views) {
    const { svg, width, height } = renderTopview(v, rails, platforms, route, ourPlatforms);
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
    const file = resolve('shots', `${v.file}.png`);
    await page.screenshot({ path: file });
    console.log(`→ ${file}`);
  }
} finally {
  await browser.close();
}
