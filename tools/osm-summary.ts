/** Prints a short summary of the raw OSM corridor file:  npm run osm:summary */
import { RAW_OSM_FILE } from './lib/corridor.ts';
import { summarizeOsmFile } from './lib/osmSummary.ts';

console.log(summarizeOsmFile(process.argv[2] ?? RAW_OSM_FILE));
