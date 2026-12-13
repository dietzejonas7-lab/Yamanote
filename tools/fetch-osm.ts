/**
 * Downloads the OSM data of the route corridor once into data/raw/ (cached;
 * the file is committed). Re-download with --force.
 *
 *   npm run fetch-osm [-- --force]
 *
 * Endpoint: overpass-api.de bans the cloud environment's IP, so the default is
 * the public instance of maps.mail.ru (user decision, Dec 2026). Override with
 * OVERPASS_URL=<interpreter url>.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { CORRIDOR_BBOX, RAW_OSM_FILE, RAW_OSM_META_FILE } from './lib/corridor.ts';
import type { OverpassResponse } from './lib/osm.ts';
import { summarizeOsmFile } from './lib/osmSummary.ts';
import { buildCorridorQuery } from './lib/overpassQuery.ts';

const DEFAULT_ENDPOINT = 'https://maps.mail.ru/osm/tools/overpass/api/interpreter';
const endpoint = process.env.OVERPASS_URL ?? DEFAULT_ENDPOINT;
const force = process.argv.includes('--force');
const RETRY_STATUS = new Set([429, 502, 503, 504]);
const MAX_ATTEMPTS = 4;

/** POSTs the query; retries busy/gateway errors (public instances are flaky). */
async function postWithRetry(url: string, query: string): Promise<string> {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'yamanote-sim-data-pipeline/0.1',
      },
      body: new URLSearchParams({ data: query }).toString(),
    });
    const text = await res.text();
    if (res.ok) return text;
    if (!RETRY_STATUS.has(res.status) || attempt >= MAX_ATTEMPTS) {
      throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
    }
    const waitS = 5 * 2 ** (attempt - 1);
    console.log(`  HTTP ${res.status}, retry ${attempt}/${MAX_ATTEMPTS - 1} in ${waitS} s`);
    await new Promise((r) => setTimeout(r, waitS * 1000));
  }
}

if (existsSync(RAW_OSM_FILE) && !force) {
  console.log(`cached: ${RAW_OSM_FILE} (use --force to download again)\n`);
} else {
  const query = buildCorridorQuery(CORRIDOR_BBOX);
  console.log(`querying ${endpoint} …`);
  const started = Date.now();
  const text = await postWithRetry(endpoint, query);
  let parsed: OverpassResponse;
  try {
    parsed = JSON.parse(text) as OverpassResponse;
  } catch {
    throw new Error(`not JSON (server error page?): ${text.slice(0, 300)}`);
  }
  if (parsed.remark) throw new Error(`Overpass remark (incomplete result): ${parsed.remark}`);
  if (!Array.isArray(parsed.elements) || parsed.elements.length === 0) {
    throw new Error('Overpass returned no elements');
  }

  mkdirSync(dirname(RAW_OSM_FILE), { recursive: true });
  writeFileSync(RAW_OSM_FILE, text);
  const meta = {
    source: 'OpenStreetMap via Overpass API',
    license: 'ODbL 1.0 – © OpenStreetMap contributors',
    endpoint,
    fetchedAt: new Date().toISOString(),
    osmBase: parsed.osm3s?.timestamp_osm_base ?? null,
    bbox: CORRIDOR_BBOX,
    query,
  };
  writeFileSync(RAW_OSM_META_FILE, `${JSON.stringify(meta, null, 2)}\n`);
  console.log(`saved ${RAW_OSM_FILE} in ${((Date.now() - started) / 1000).toFixed(1)} s\n`);
}

console.log(summarizeOsmFile(RAW_OSM_FILE));
