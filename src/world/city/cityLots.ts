/**
 * Lots of a block: walking along the block, each stretch of frontage gets a
 * use picked from the mix of the place (houses in the outskirts, offices by
 * the stations, towers in the high-rise districts). Big buildings take the
 * whole depth of the block; small ones share it back to back, one facing
 * each street. Lots that do not lie on free land are dropped. Engine-free.
 */
import type { CityLand } from './cityLand.ts';
import { centrality, inStationSquare, isSuburb, towerDistrictAt } from './cityPlan.ts';
import type { Block } from './cityRows.ts';
import { between, mulberry32, seedOf, weighted, type Rand } from './rng.ts';

export type LotKind =
  | 'house'
  | 'apartment'
  | 'mansion'
  | 'mixed'
  | 'office'
  | 'store'
  | 'tower'
  | 'parking'
  | 'park'
  | 'field'
  | 'square';

export interface Lot {
  side: 1 | -1;
  sa: number;
  sb: number;
  /** Distance from the line of its inner and outer edge (positive). */
  inner: number;
  outer: number;
  /** The street it faces: the one nearer the line ('in') or the one beyond ('out'). */
  facing: 'in' | 'out';
  kind: LotKind;
  centrality: number;
  seed: number;
}

// PLACEHOLDER(city-plan): lot frontages in metres, typical for Tokyo.
const FRONTAGE: Record<LotKind, [number, number]> = {
  house: [7, 11],
  apartment: [11, 17],
  mansion: [16, 32],
  mixed: [6, 11],
  office: [18, 40],
  store: [30, 60],
  tower: [45, 80],
  parking: [9, 22],
  park: [20, 45],
  field: [15, 40],
  square: [0, 0],
};
/** Uses that take the whole depth of a block. */
const FULL_DEPTH = new Set<LotKind>(['mansion', 'office', 'store', 'tower', 'park', 'field']);
/** Blocks at least this deep hold two rows of small lots back to back. */
const SPLIT_DEPTH_M = 24;
/** The last lot of a block absorbs a rest shorter than this. */
const MIN_LOT_M = 6;

type Mix = Partial<Record<LotKind, number>>;

/** The mix of uses at a place. */
export function lotMix(land: CityLand, s: number, l: number): Mix {
  const { plan } = land;
  if (towerDistrictAt(plan, s, l)) return { tower: 50, office: 25, mansion: 10, park: 8, parking: 7 };
  if (isSuburb(plan, s, l)) return { house: 62, apartment: 8, field: 22, parking: 4, park: 4 };
  const c = centrality(plan, s, l);
  if (c < 0.25) return { house: 55, apartment: 17, mansion: 12, mixed: 5, office: 2, parking: 6, park: 3 };
  if (c < 0.5) return { house: 30, apartment: 14, mansion: 28, mixed: 15, office: 6, parking: 5, park: 2 };
  if (c < 0.75) return { house: 6, apartment: 6, mansion: 26, mixed: 30, office: 24, store: 4, parking: 4 };
  return { mansion: 15, mixed: 30, office: 38, store: 10, parking: 3, tower: 4 };
}

function smallMix(mix: Mix): Mix {
  const out: Mix = {};
  for (const [k, w] of Object.entries(mix) as [LotKind, number][]) if (!FULL_DEPTH.has(k)) out[k] = w;
  return Object.keys(out).length ? out : { house: 1 };
}

/** All lots of a block that lie on free land. */
export function blockLots(land: CityLand, block: Block): Lot[] {
  const { row, side } = block;
  const r: Rand = mulberry32(seedOf(side, row.index, block.index, 9));
  const depth = row.outer - row.inner;
  const midD = (row.inner + row.outer) / 2;
  const out: Lot[] = [];
  const add = (sa: number, sb: number, inner: number, outer: number, facing: Lot['facing'], kind: LotKind) => {
    if (!land.isFree(sa, sb, side * inner, side * outer)) return;
    const c = centrality(land.plan, (sa + sb) / 2, side * (inner + outer) / 2);
    out.push({ side, sa, sb, inner, outer, facing, kind, centrality: c, seed: seedOf(side, row.index, block.index, out.length, 3) });
  };
  let s = block.sa;
  while (block.sb - s > 1) {
    const k = Math.max(0.35, land.frame.curvature(s) === 0 ? 1 : 1 - land.frame.curvature(s) * side * midD);
    // The station square: the first row of lots round the middle of each of our platforms.
    if (row.index === 0 && inStationSquare(land.plan, s)) {
      let e = s;
      while (e < block.sb && inStationSquare(land.plan, e)) e += 1;
      add(s, Math.min(e, block.sb), row.inner, row.outer, 'in', 'square');
      s = e;
      continue;
    }
    const mix = lotMix(land, s, side * midD);
    let kind = weighted(r, mix);
    const wantsFull = FULL_DEPTH.has(kind) || depth < SPLIT_DEPTH_M;
    if (kind === 'tower' && depth < 40) kind = 'office';
    let len = between(r, ...FRONTAGE[kind]) / k;
    if (block.sb - (s + len) < MIN_LOT_M / k) len = block.sb - s;
    const e = Math.min(block.sb, s + len);
    if (wantsFull) add(s, e, row.inner, row.outer, r() < 0.8 ? 'in' : 'out', kind);
    else {
      const split = midD + between(r, -0.12, 0.12) * depth;
      add(s, e, row.inner, split, 'in', kind);
      // The back row has its own lots, of the same frontage or two smaller ones.
      const back = weighted(r, smallMix(mix));
      if (r() < 0.35 && (e - s) * k > 13) {
        const m = (s + e) / 2;
        add(s, m, split, row.outer, 'out', back);
        add(m, e, split, row.outer, 'out', weighted(r, smallMix(mix)));
      } else add(s, e, split, row.outer, 'out', back);
    }
    s = e;
  }
  return out;
}
