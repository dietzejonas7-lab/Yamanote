import type { BBox } from './corridor.ts';

/**
 * Overpass QL for everything phase 1 needs from OSM inside the bbox:
 * - railway tracks (incl. railway:track_ref, layer, bridge, maxspeed tags),
 * - platforms (ways and multipolygon relations, with all their nodes),
 * - station / stop / switch / signal / milestone nodes,
 * - all route relations (train and railway infrastructure) using those tracks:
 *   tags only (their member lists span whole lines, ~6 MB in total), plus the
 *   full member lists of the relations whose name matches `fullRoutePattern`
 *   (Yamanote and the parallel Keihin-Tōhoku line, needed to identify tracks).
 */
export const FULL_ROUTE_PATTERN = '山手線|京浜東北線';

export function buildCorridorQuery(
  b: BBox,
  timeoutSeconds = 180,
  fullRoutePattern: string = FULL_ROUTE_PATTERN,
): string {
  const box = `(${b.south},${b.west},${b.north},${b.east})`;
  return [
    `[out:json][timeout:${timeoutSeconds}];`,
    `(`,
    `  way["railway"~"^(rail|platform|platform_edge)$"]${box};`,
    `  way["public_transport"="platform"]${box};`,
    `  relation["railway"="platform"]${box};`,
    `  relation["public_transport"="platform"]${box};`,
    `  node["railway"~"^(station|halt|stop|switch|buffer_stop|signal|milestone)$"]${box};`,
    `  node["public_transport"~"^(stop_position|platform)$"]${box};`,
    `)->.base;`,
    `(.base; .base >>;);`,
    `out body qt;`,
    `way["railway"="rail"]${box};`,
    `rel(bw)["route"~"^(train|railway)$"]->.routes;`,
    `.routes out tags qt;`,
    `rel.routes["name"~"${fullRoutePattern}"];`,
    `out body qt;`,
  ].join('\n');
}
