/**
 * The plan of the invented city round the line: how far it reaches, where
 * it is dense (round the stations and in the high-rise districts) and where
 * it thins out into a suburb (round the stations of other lines).
 * Engine-free.
 *
 * PLACEHOLDER(city-plan): an invented Tokyo-style city with typical values
 * chosen by eye (street widths, block and lot sizes, heights); no real place.
 */
import type { RouteData } from '../routeData.ts';
import { mergeIntervals, type Interval } from './railwayLand.ts';

/** The city goes on this far beyond both ends of the line. */
export const CITY_BEYOND_ENDS_M = 600;
/** Half width of the city either side of the line. */
export const CITY_HALF_WIDTH_M = 1200;
/** Road between the railway fence and the first lots (narrow street, 生活道路). */
export const RAILSIDE_ROAD_M = 5;
/** Distance bands from the line: near (full detail), middle, far (plain boxes). */
export const NEAR_BAND_M = 220;
export const MID_BAND_M = 600;
/** Beyond this the city thins out into houses and fields. */
export const SUBURB_FROM_M = 1000;
/** Lots stand this much above the street (kerb). */
export const LOT_KERB_M = 0.12;
/** A station square (駅前広場) either side of each of our stations, this long, round the platform middle. */
export const STATION_SQUARE_M = 80;
/** Suburb round a station of another line: reach along the line beyond its platforms and across. */
const SUBURB_ALONG_M = 450;
const SUBURB_ACROSS_M = 350;

/** A district of high-rise towers, placed relative to one of our stations. */
interface TowerDistrictDef {
  near: string;
  /** s range relative to the platform middle; lateral range (signed, |l0| < |l1|). */
  from: number;
  to: number;
  l0: number;
  l1: number;
  floors: [number, number];
  /** Share of office towers (the rest are residential towers, タワーマンション). */
  office: number;
}

const TOWER_DISTRICTS: readonly TowerDistrictDef[] = [
  // Business district west of Hanamizaka: the main skyline.
  { near: 'JY02', from: -150, to: 650, l0: 260, l1: 820, floors: [30, 52], office: 0.85 },
  // Offices east of Chiyobashi.
  { near: 'JY01', from: -450, to: 250, l0: -200, l1: -650, floors: [22, 40], office: 0.6 },
  // Residential towers ahead of Aobacho.
  { near: 'JY03', from: 700, to: 1600, l0: 200, l1: 700, floors: [25, 45], office: 0.15 },
];

export interface Rect {
  s0: number;
  s1: number;
  /** Lateral offsets, l0 < l1. */
  l0: number;
  l1: number;
}

export interface TowerDistrict extends Rect {
  floors: [number, number];
  office: number;
}

export interface CityPlan {
  readonly sMin: number;
  readonly sMax: number;
  /** Platform middles of our stations. */
  readonly stations: readonly number[];
  readonly towers: readonly TowerDistrict[];
  readonly suburbs: readonly Rect[];
  /** Areas left out of the city (other lines' stations with their squares). */
  readonly exclusions: readonly Rect[];
}

export function createCityPlan(route: RouteData, exclusions: readonly Rect[] = []): CityPlan {
  const mid = new Map(
    route.stations.map((st) => {
      const p = route.platforms.find((pl) => pl.id === st.platform);
      return [st.id, p ? (p.s0 + p.s1) / 2 : st.stopS];
    }),
  );
  const towers = TOWER_DISTRICTS.flatMap((d): TowerDistrict[] => {
    const m = mid.get(d.near);
    if (m === undefined) return [];
    return [{ s0: m + d.from, s1: m + d.to, l0: Math.min(d.l0, d.l1), l1: Math.max(d.l0, d.l1), floors: d.floors, office: d.office }];
  });
  const suburbs = route.otherStations.map((st): Rect => {
    const s0 = Math.min(...st.platforms.map((p) => p.s0));
    const s1 = Math.max(...st.platforms.map((p) => p.s1));
    const l = st.platforms.reduce((sum, p) => sum + (p.left + p.right) / 2, 0) / Math.max(1, st.platforms.length);
    return { s0: s0 - SUBURB_ALONG_M, s1: s1 + SUBURB_ALONG_M, l0: l - SUBURB_ACROSS_M, l1: l + SUBURB_ACROSS_M };
  });
  return {
    sMin: -CITY_BEYOND_ENDS_M,
    sMax: route.length + CITY_BEYOND_ENDS_M,
    stations: [...mid.values()],
    towers,
    suburbs,
    exclusions,
  };
}

const inside = (r: Rect, s: number, l: number, pad = 0) => s >= r.s0 - pad && s <= r.s1 + pad && l >= r.l0 - pad && l <= r.l1 + pad;

/** Where the city lies at s (lateral ranges, sorted). */
export function cityRanges(plan: CityPlan, s: number): Interval[] {
  const list: Interval[] = [{ lo: -CITY_HALF_WIDTH_M, hi: CITY_HALF_WIDTH_M }];
  for (const r of plan.suburbs) if (s >= r.s0 && s <= r.s1) list.push({ lo: r.l0, hi: r.l1 });
  return mergeIntervals(list, 0);
}

export function towerDistrictAt(plan: CityPlan, s: number, l: number): TowerDistrict | undefined {
  return plan.towers.find((d) => inside(d, s, l));
}

export function isSuburb(plan: CityPlan, s: number, l: number): boolean {
  return Math.abs(l) > SUBURB_FROM_M || plan.suburbs.some((r) => inside(r, s, l));
}

/** Whether (s, l) lies in the square in front of one of our stations (first row of lots only). */
export function inStationSquare(plan: CityPlan, s: number): boolean {
  return plan.stations.some((m) => Math.abs(s - m) <= STATION_SQUARE_M / 2);
}

/**
 * How central a place is, 0 (outskirts) … 1 (by a station or in a high-rise
 * district): picks the mix and height of the buildings.
 */
export function centrality(plan: CityPlan, s: number, l: number): number {
  const a = Math.abs(l);
  let c = 0.15 * Math.exp(-a / 700);
  for (const m of plan.stations) {
    const along = (s - m) / 280;
    const across = Math.max(0, a - 30) / 220;
    c = Math.max(c, Math.exp(-(along * along) - across * across));
  }
  for (const d of plan.towers) if (inside(d, s, l, 120)) c = Math.max(c, inside(d, s, l) ? 0.9 : 0.6);
  return Math.min(1, c);
}

/** Detail level by distance from the line: 2 near, 1 middle, 0 far. */
export function detailAt(l: number): 0 | 1 | 2 {
  const a = Math.abs(l);
  return a < NEAR_BAND_M ? 2 : a < MID_BAND_M ? 1 : 0;
}
