/**
 * Station kit, layout of the platform furniture: canopy extent, column and
 * sign positions along each platform, and which neighbour station a sign
 * names on which side. Engine-free.
 */
import { benches, nearStairs } from './platformFurnitureLayout.ts';
import type { PlatformData, RouteData, StationName } from './routeData.ts';

// PLACEHOLDER(platform-canopy): typical JR island-platform canopy, values not
// from a source. Uncovered platform ends, column spacing, set-back of the roof
// edge from the platform edge, heights above the platform surface.
export const CANOPY_END_GAP_M = 15;
export const COLUMN_SPACING_M = 10;
export const ROOF_EDGE_INSET_M = 0.3;
export const ROOF_EAVE_HEIGHT_M = 3.3;
export const ROOF_RIDGE_HEIGHT_M = 3.6;
export const ROOF_THICKNESS_M = 0.2;
const COLUMN_CLEAR_OF_STAIRS_M = 0.8;

// PLACEHOLDER(station-sign): hanging station name signs (駅名標) on the
// column line, one every few column bays.
export const SIGN_EVERY_BAYS = 4;

export interface CanopyLayout {
  s0: number;
  s1: number;
  /** Lateral offset of the ridge (platform centreline) and of the eaves. */
  centre: number;
  left: number;
  right: number;
  /** s of the columns, on the centreline (none inside a stairwell). */
  columns: number[];
  /** s of the hanging signs, midway between two columns. */
  signs: number[];
  /** s of the bench pairs, midway between two columns. */
  benches: number[];
}

export function canopyLayout(p: PlatformData): CanopyLayout {
  const s0 = p.s0 + CANOPY_END_GAP_M;
  const s1 = p.s1 - CANOPY_END_GAP_M;
  const bays = Math.max(1, Math.round((s1 - s0 - COLUMN_SPACING_M) / COLUMN_SPACING_M));
  const step = (s1 - s0 - COLUMN_SPACING_M) / bays;
  const grid = Array.from({ length: bays + 1 }, (_, i) => s0 + COLUMN_SPACING_M / 2 + i * step);
  const signs: number[] = [];
  // Signs in every SIGN_EVERY_BAYS-th bay, starting with the second, ending before the last.
  for (let i = 1; i < bays - 1; i += SIGN_EVERY_BAYS) signs.push((grid[i]! + grid[i + 1]!) / 2);
  // The roof spans the stairwells without columns.
  const columns = grid.filter((s) => !nearStairs(p, s, COLUMN_CLEAR_OF_STAIRS_M));
  return {
    s0,
    s1,
    centre: (p.left + p.right) / 2,
    left: p.left - ROOF_EDGE_INSET_M,
    right: p.right + ROOF_EDGE_INSET_M,
    columns,
    signs,
    benches: benches(p, grid),
  };
}

export interface SignFace {
  station: StationName;
  /** +1: the face looks to the left of our direction of travel, −1: to the right. */
  facing: 1 | -1;
  /** Neighbour stations printed on the viewer's left and right. */
  left?: StationName;
  right?: StationName;
}

/**
 * Both faces of the signs of station i. A viewer facing a sign that looks to
 * our left has increasing s on their left: the next station is printed there.
 */
export function signFaces(route: Pick<RouteData, 'stations' | 'beyond'>, i: number): [SignFace, SignFace] {
  const st = route.stations[i]!;
  const prev = route.stations[i - 1] ?? route.beyond?.before;
  const next = route.stations[i + 1] ?? route.beyond?.after;
  return [
    { station: st, facing: 1, left: next, right: prev },
    { station: st, facing: -1, left: prev, right: next },
  ];
}

/**
 * The next stations (at most two) a train on this track runs to from station
 * i: forward = in our direction of travel. For the 「…方面」 on the track signs.
 */
export function directionOf(route: Pick<RouteData, 'stations' | 'beyond'>, i: number, forward: boolean): StationName[] {
  const order: StationName[] = [
    ...(route.beyond?.before ? [route.beyond.before] : []),
    ...route.stations,
    ...(route.beyond?.after ? [route.beyond.after] : []),
  ];
  const k = order.indexOf(route.stations[i]!);
  return forward ? order.slice(k + 1, k + 3) : order.slice(Math.max(0, k - 2), k).reverse();
}
