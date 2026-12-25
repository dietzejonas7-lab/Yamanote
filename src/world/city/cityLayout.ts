/**
 * The whole city layout: plan, land, streets and blocks, worked out once at
 * start; lots and buildings are made per chunk from their own seeds, so any
 * part can be built in any order. Engine-free.
 */
import type { RouteData } from '../routeData.ts';
import type { TrackPath } from '../trackPath.ts';
import { buildingFor, type BuildingSpec } from './buildingSpec.ts';
import { createCityFrame } from './cityFrame.ts';
import { createCityLand, type CityLand } from './cityLand.ts';
import { blockLots, type Lot } from './cityLots.ts';
import { CITY_HALF_WIDTH_M, createCityPlan, RAILSIDE_ROAD_M, type Rect } from './cityPlan.ts';
import { cityRows, crossRoads, rowBlocks, type Block, type CrossRoad, type Row } from './cityRows.ts';
import { createRailwayLand, ownStrip } from './railwayLand.ts';

/** Share of the line along which the railway land is no wider than where the rows start. */
const EDGE_QUANTILE = 0.85;

export interface CityLayout {
  readonly land: CityLand;
  readonly roads: readonly CrossRoad[];
  readonly rows: readonly Row[];
  readonly blocks: readonly Block[];
  /** Blocks starting in [s0, s1); `first`/`last` also take those before s0 / from s1 on. */
  blocksIn(s0: number, s1: number, first?: boolean, last?: boolean): Block[];
  lotsOf(block: Block): Lot[];
}

export function createCityLayout(route: RouteData, path: TrackPath, exclusions: readonly Rect[] = []): CityLayout {
  const plan = createCityPlan(route, exclusions);
  const frame = createCityFrame(path, route.alignment, plan.sMin, plan.sMax);
  const railway = createRailwayLand(route.sideTracks, route.length, plan.sMin, plan.sMax);
  const land = createCityLand(plan, frame, railway);
  const roads = crossRoads(plan.sMin, plan.sMax);
  const rows: Row[] = [];
  const blocks: Block[] = [];
  for (const side of [1, -1] as const) {
    // Rows start past the railside road beyond the railway land round our own track, as wide as it
    // is along most of the line; where it is wider still, the lots in the way are left out.
    const edges: number[] = [];
    for (let s = 0; s <= route.length; s += 5) {
      const strip = ownStrip(railway, s);
      edges.push(side === 1 ? strip.hi : -strip.lo);
    }
    edges.sort((a, b) => a - b);
    const edge = edges[Math.floor(EDGE_QUANTILE * (edges.length - 1))]!;
    const reach = Math.max(CITY_HALF_WIDTH_M, ...plan.suburbs.map((r) => Math.max(side * r.l0, side * r.l1)));
    for (const row of cityRows(side, edge + RAILSIDE_ROAD_M, reach)) {
      rows.push(row);
      const mid = (side * (row.inner + row.outer)) / 2;
      blocks.push(...rowBlocks(row, roads, plan.sMin, plan.sMax, (s) => 1 - frame.curvature(s) * mid));
    }
  }
  blocks.sort((a, b) => a.sa - b.sa);
  return {
    land,
    roads,
    rows,
    blocks,
    blocksIn(s0, s1, first = false, last = false) {
      return blocks.filter((b) => (first || b.sa >= s0) && (last || b.sa < s1));
    },
    lotsOf: (block) => blockLots(land, block),
  };
}

/** Lots and buildings of the blocks starting in [s0, s1). */
export function chunkContent(layout: CityLayout, s0: number, s1: number, first = false, last = false): { lots: Lot[]; buildings: BuildingSpec[] } {
  const lots = layout.blocksIn(s0, s1, first, last).flatMap((b) => layout.lotsOf(b));
  const buildings = lots.flatMap((lot) => {
    const b = buildingFor(layout.land, lot);
    return b ? [b] : [];
  });
  return { lots, buildings };
}
