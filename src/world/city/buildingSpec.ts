/**
 * From a lot to a building: its footprint on the ground (rectangular, along
 * our line), number of floors, roof, colours and facade features, picked by
 * use and centrality. Engine-free.
 *
 * PLACEHOLDER(city-buildings): typical Japanese values by eye (floor heights,
 * setbacks, colours); no real buildings.
 */
import type { CityLand } from './cityLand.ts';
import { detailAt, LOT_KERB_M, towerDistrictAt } from './cityPlan.ts';
import type { Lot, LotKind } from './cityLots.ts';
import { between, intBetween, mulberry32, pick, type Rand } from './rng.ts';
import { GROUND_BELOW_RAIL_M } from '../trackConstants.ts';

export type BuildingKind = Extract<LotKind, 'house' | 'apartment' | 'mansion' | 'mixed' | 'office' | 'store' | 'tower'>;
export type RoofKind = 'flat' | 'parapet' | 'gable' | 'hip';

export interface BuildingSpec {
  kind: BuildingKind;
  /** s of the lot's middle (for chunks). */
  s: number;
  /** Centre of the footprint; unit axes along the line (a) and across to the left (n), in x/z. */
  x: number;
  z: number;
  ax: number;
  az: number;
  halfAlong: number;
  halfAcross: number;
  /** The front looks across to the left (+1, positive lateral) or to the right (−1). */
  front: 1 | -1;
  /** Ground level under it (lot top). */
  base: number;
  floors: number;
  floorH: number;
  /** Height of the ground floor (shop fronts, entrance halls) or the plinth below the first windows. */
  groundH: number;
  /** Top of the highest windows above the base. */
  windowTop: number;
  /** Top of the walls above the base (parapet top or eaves). */
  height: number;
  roof: RoofKind;
  wall: number;
  roofColour: number;
  /** Colour of balcony fronts and frames. */
  trim: number;
  /** Index into the facade material's glass colours. */
  glass: number;
  shop: boolean;
  balcony: boolean;
  corridor: boolean;
  /** Glass curtain wall (offices, towers). */
  curtain: boolean;
  detail: 0 | 1 | 2;
  seed: number;
  /** Towers: floors of the podium and how far the tower steps in from its edge. */
  podium?: { floors: number; inset: number };
  /** Towers: corners cut off by this much (0 = square corners). */
  chamfer: number;
}

const HOUSE_WALLS = [0xe9e4d8, 0xdcd6c8, 0xcdc3b0, 0xf1efe9, 0xb9ab95, 0x8f867a, 0xa8aaa7, 0x6f6b66, 0xd8cbb5];
const HOUSE_ROOFS = [0x4a4f57, 0x3a4252, 0x5a4a3e, 0x66686b, 0x2f3338, 0x6b4f3f, 0x3f5160];
const TILE_WALLS = [0xe8e2d5, 0xd9cdb8, 0xc6b59b, 0xa88f75, 0xedeae3, 0xc2beb6, 0xb59a80, 0x8e7a68];
const OFFICE_WALLS = [0xbcbfc2, 0xa0a5aa, 0xd2d3d1, 0x8b9095, 0xc8c3b8, 0x9aa3ab];
const MIXED_WALLS = [0xa6a199, 0xcac3b5, 0x7f7c78, 0xb5a790, 0xd7d2c9, 0x9b8f82, 0xe0dbd0];
const STORE_WALLS = [0xe3e0d8, 0xcfc9bd, 0xb9bcbf, 0xd9d0c0];
const TOWER_WALLS = [0x8e9aa6, 0xa5afb7, 0x75828e, 0xcfd2d3, 0xb8bec4];
const TRIMS = [0xf2f1ec, 0xdedbd3, 0x9a9b9b, 0x6d6e70];

/** Setbacks from the lot edges: front, back, each side (m). */
const SETBACK: Record<BuildingKind, [front: [number, number], back: number, side: [number, number]]> = {
  house: [[1, 3], 0.8, [0.5, 0.9]],
  apartment: [[1, 2.5], 0.8, [0.6, 1]],
  mansion: [[1.5, 4], 1, [0.8, 1.6]],
  mixed: [[0, 0.5], 0.3, [0.1, 0.3]],
  office: [[1, 5], 1, [0.6, 1.6]],
  store: [[2, 6], 1, [1, 2]],
  tower: [[6, 14], 5, [5, 9]],
};

/**
 * Deepest building per use (m, from the street): detached houses and small
 * flats stand at the front of a deep lot with a yard behind, mid-rise blocks
 * are slabs. PLACEHOLDER(city-buildings): typical sizes by eye.
 */
const MAX_DEPTH: Record<BuildingKind, [number, number]> = {
  house: [8, 12],
  apartment: [8, 11],
  mansion: [12, 18],
  mixed: [10, 18],
  office: [16, 40],
  store: [25, 50],
  tower: [30, 70],
};

/** Widest house or small block of flats along the street (m); a wider lot keeps a side yard. */
const MAX_WIDTH: Partial<Record<BuildingKind, [number, number]>> = {
  house: [9, 13],
  apartment: [12, 22],
};

export const LOT_TOP_M = -GROUND_BELOW_RAIL_M + LOT_KERB_M;

function floorsFor(kind: BuildingKind, c: number, r: Rand, towerFloors?: [number, number]): number {
  const clamp = (v: number, a: number, b: number) => Math.round(Math.max(a, Math.min(b, v)));
  switch (kind) {
    case 'house':
      return r() < 0.75 ? 2 : 3;
    case 'apartment':
      return r() < 0.6 ? 2 : 3;
    case 'mansion':
      return clamp(4 + c * 10 + between(r, -3, 3), 3, 15);
    case 'mixed':
      return clamp(3 + c * 6 + between(r, -1, 3), 3, 12);
    case 'office':
      return clamp(6 + c * 10 + between(r, -3, 4), 5, 20);
    case 'store':
      return intBetween(r, 3, 8);
    case 'tower':
      return intBetween(r, ...(towerFloors ?? [25, 40]));
  }
}

/** The building on a lot, or undefined for open lots (parking, park, field, square) and lots too small. */
export function buildingFor(land: CityLand, lot: Lot): BuildingSpec | undefined {
  if (!['house', 'apartment', 'mansion', 'mixed', 'office', 'store', 'tower'].includes(lot.kind)) return undefined;
  let kind = lot.kind as BuildingKind;
  const { frame, plan } = land;
  const r = mulberry32(lot.seed);
  const sc = (lot.sa + lot.sb) / 2;
  const lIn = lot.side * lot.inner;
  const lOut = lot.side * lot.outer;
  // Length along the lot on the ground: the shorter of its two long edges.
  const k = (l: number) => Math.min(...[lot.sa, sc, lot.sb].map((s) => Math.max(0, 1 - frame.curvature(s) * l)));
  const length = (lot.sb - lot.sa) * Math.min(k(lIn), k(lOut));
  const [[f0, f1], back, [s0, s1]] = SETBACK[kind];
  const front = between(r, f0, f1);
  const side = between(r, s0, s1);
  const widest = MAX_WIDTH[kind];
  const along = Math.min(length - 2 * side, widest ? between(r, ...widest) : Infinity);
  const across = Math.min(lot.outer - lot.inner - front - back, between(r, ...MAX_DEPTH[kind]));
  if (along < 4 || across < 5) return undefined;
  if (kind === 'mixed' && along > 14) kind = 'office';
  if (kind === 'tower' && (along < 26 || across < 22)) kind = 'office';
  // The footprint's middle, measured out from the line.
  const d0 = lot.facing === 'in' ? lot.inner + front : lot.inner + back;
  const dMid = d0 + across / 2;
  const [x, z] = frame.point(sc, lot.side * dMid);
  const [ax, az] = frame.tangent(sc);
  const district = towerDistrictAt(plan, sc, lot.side * dMid);
  const c = lot.centrality;
  const floors = floorsFor(kind, c, r, district?.floors);
  const office = kind === 'tower' ? r() < (district?.office ?? 0.5) : false;
  const floorH = { house: 2.85, apartment: 2.8, mansion: 3.0, mixed: 3.3, office: 3.8, store: 4.5, tower: office ? 4.0 : 3.15 }[kind];
  const groundH = { house: 0.4, apartment: 0.4, mansion: 3.4, mixed: 4.0, office: 5.0, store: 5.0, tower: 6.0 }[kind];
  const pitched = (kind === 'house' && r() < 0.85) || (kind === 'apartment' && r() < 0.4);
  const roof: RoofKind = pitched ? (r() < 0.6 ? 'gable' : 'hip') : kind === 'house' ? 'flat' : 'parapet';
  const parapet = roof === 'parapet' ? (kind === 'tower' ? 2.5 : 1.0) : 0.3;
  const wall = pick(r, { house: HOUSE_WALLS, apartment: HOUSE_WALLS, mansion: TILE_WALLS, mixed: MIXED_WALLS, office: OFFICE_WALLS, store: STORE_WALLS, tower: office ? TOWER_WALLS : TILE_WALLS }[kind]);
  const residentialTower = kind === 'tower' && !office;
  // Houses and flats have their plinth below the first floor; the others a taller ground floor.
  const windowTop = groundH + (kind === 'house' || kind === 'apartment' ? floors : floors - 1) * floorH;
  return {
    kind,
    s: sc,
    x,
    z,
    ax,
    az,
    halfAlong: along / 2,
    halfAcross: across / 2,
    front: (lot.facing === 'in' ? -lot.side : lot.side) as 1 | -1,
    base: LOT_TOP_M,
    floors,
    floorH,
    groundH,
    windowTop,
    height: windowTop + parapet,
    roof,
    wall,
    roofColour: pick(r, HOUSE_ROOFS),
    trim: pick(r, TRIMS),
    glass: kind === 'office' || (kind === 'tower' && office) ? pick(r, [0, 2, 4, 7, 6]) : pick(r, [0, 1, 3, 5, 6]),
    shop: kind === 'mixed' || kind === 'store' || (kind === 'office' && r() < 0.5) || (kind === 'mansion' && c > 0.5 && r() < 0.5),
    balcony: kind === 'apartment' || kind === 'mansion' || residentialTower,
    corridor: (kind === 'apartment' || kind === 'mansion') && r() < 0.7,
    curtain: (kind === 'office' && r() < 0.35) || (kind === 'tower' && office),
    detail: kind === 'tower' ? Math.max(1, detailAt(lot.side * dMid)) as 1 | 2 : detailAt(lot.side * dMid),
    seed: lot.seed,
    podium: kind === 'tower' ? { floors: office ? intBetween(r, 3, 6) : intBetween(r, 2, 3), inset: between(r, 3, 7) } : undefined,
    chamfer: kind === 'tower' && r() < 0.45 ? between(r, 3, 8) : 0,
  };
}
