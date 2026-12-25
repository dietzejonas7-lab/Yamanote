/**
 * Streets and blocks of the city in the track frame: on each side, rows of
 * blocks parallel to the line with streets between them (narrow streets,
 * every few rows a wider one, now and then an arterial road), each row cut
 * into blocks by cross streets; a few major cross roads run through all
 * rows. Engine-free; the same seeds always give the same streets.
 */
import { MID_BAND_M, NEAR_BAND_M } from './cityPlan.ts';
import { between, mulberry32, seedOf } from './rng.ts';

// PLACEHOLDER(city-plan): street widths and block sizes, typical for Tokyo's inner suburbs.
/** Every this many rows the street is a wider two-lane road. */
const COLLECTOR_EVERY = 4;

export interface Row {
  side: 1 | -1;
  index: number;
  /** Distance from the line of the row's inner and outer edge (positive, inner < outer). */
  inner: number;
  outer: number;
  /** Width of the street outside the row. */
  streetOut: number;
}

export interface CrossRoad {
  s: number;
  width: number;
}

export interface Block {
  side: 1 | -1;
  row: Row;
  /** Index along the row. */
  index: number;
  sa: number;
  sb: number;
}

function band<T>(d: number, near: T, mid: T, far: T): T {
  return d < NEAR_BAND_M ? near : d < MID_BAND_M ? mid : far;
}

/** Rows on one side, from `start` (distance from the line) out to `reach`. */
export function cityRows(side: 1 | -1, start: number, reach: number): Row[] {
  const r = mulberry32(seedOf(side, 11));
  const rows: Row[] = [];
  let d = start;
  let arterialAt = between(r, 420, 620);
  for (let index = 0; d < reach; index++) {
    const depth = between(r, ...band<[number, number]>(d, [26, 38], [36, 58], [48, 85]));
    let street = between(r, ...band<[number, number]>(d, [4, 6], [4.5, 6.5], [5, 7]));
    if (d + depth > arterialAt) {
      street = between(r, 18, 24);
      arterialAt = d + depth + between(r, 500, 750);
    } else if (index % COLLECTOR_EVERY === COLLECTOR_EVERY - 1) street = between(r, 8, 12);
    rows.push({ side, index, inner: d, outer: d + depth, streetOut: street });
    d += depth + street;
  }
  return rows;
}

/** Major cross roads through all rows on both sides. */
export function crossRoads(sMin: number, sMax: number): CrossRoad[] {
  const r = mulberry32(seedOf(97));
  const out: CrossRoad[] = [];
  for (let s = sMin + between(r, 150, 350); s < sMax; s += between(r, 380, 650)) out.push({ s, width: between(r, 12, 16) });
  return out;
}

/**
 * Blocks of one row between sMin and sMax. `stretch(s)` is the length along
 * the row per metre of s, so blocks have their length on the ground.
 */
export function rowBlocks(row: Row, roads: readonly CrossRoad[], sMin: number, sMax: number, stretch: (s: number) => number): Block[] {
  const r = mulberry32(seedOf(row.side, row.index, 5));
  const d = row.inner;
  const [l0, l1] = band<[number, number]>(d, [45, 110], [70, 150], [100, 200]);
  const [w0, w1] = band<[number, number]>(d, [4, 6], [4.5, 6.5], [5, 7]);
  const out: Block[] = [];
  let s = sMin + between(r, 0, 40);
  while (s < sMax) {
    const k = Math.max(0.35, stretch(s));
    let sb = s + between(r, l0, l1) / k;
    let next = sb + between(r, w0, w1) / k;
    for (const road of roads) {
      const a = road.s - road.width / (2 * k);
      const b = road.s + road.width / (2 * k);
      if (a < next && b > s) {
        sb = Math.min(sb, a);
        next = Math.max(next, b);
      }
    }
    if ((sb - s) * k >= 12) out.push({ side: row.side, row, index: out.length, sa: s, sb: Math.min(sb, sMax) });
    s = next;
  }
  return out;
}
