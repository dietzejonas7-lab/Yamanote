/**
 * Line definition (tools/line/definition.ts) → data/processed/line.json.
 *
 *   npm run build-world
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildLine } from './line/build.ts';
import { LINE } from './line/definition.ts';

export const ROUTE_FILE = 'data/processed/line.json';

const { route, report } = buildLine(LINE);
mkdirSync('data/processed', { recursive: true });
const json = `${JSON.stringify(route)}\n`;
writeFileSync(ROUTE_FILE, json);
console.log(report.join('\n'));
console.log(`\nwrote ${ROUTE_FILE} (${(json.length / 1024).toFixed(0)} KB)`);
