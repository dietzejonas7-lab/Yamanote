/**
 * Playable route definition (facts from CLAUDE.md, verified against OSM by
 * tools/build-world.ts).
 */

/** OSM route relation "JR山手線 (内回り)" / "JR Yamanote Line (Inner)". */
export const INNER_LOOP_RELATION = 1972960;

export interface RouteStation {
  id: string;
  nameJa: string;
  nameEn: string;
  /** Track number of the inner loop at this station. */
  track: string;
}

export const ROUTE_STATIONS: readonly RouteStation[] = [
  { id: 'JY01', nameJa: '東京', nameEn: 'Tokyo', track: '4' },
  { id: 'JY02', nameJa: '神田', nameEn: 'Kanda', track: '3' },
  { id: 'JY03', nameJa: '秋葉原', nameEn: 'Akihabara', track: '2' },
];
