/**
 * Raw OSM corridor data → data/processed/route-<corridor>.json.
 *
 *   npm run build-world
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { CORRIDOR_ID, RAW_OSM_FILE } from './lib/corridor.ts';
import { indexElements, loadOverpassFile } from './lib/osm.ts';
import { buildRoute } from './lib/routeBuild.ts';
import { INNER_LOOP_RELATION, ROUTE_STATIONS } from './lib/stations.ts';

export const ROUTE_FILE = `data/processed/route-${CORRIDOR_ID}.json`;

const raw = loadOverpassFile(RAW_OSM_FILE);
const { route, report } = buildRoute(indexElements(raw.elements), {
  id: `yamanote-inner:${CORRIDOR_ID}`,
  relationId: INNER_LOOP_RELATION,
  stations: ROUTE_STATIONS,
  osmBase: raw.osm3s?.timestamp_osm_base ?? null,
});

mkdirSync('data/processed', { recursive: true });
const json = `${JSON.stringify(route)}\n`;
writeFileSync(ROUTE_FILE, json);
console.log(report.join('\n'));
console.log(`\nwrote ${ROUTE_FILE} (${(json.length / 1024).toFixed(0)} KB)`);
