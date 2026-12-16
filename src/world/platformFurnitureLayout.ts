/**
 * Station kit, layout of what stands on an island platform: stairwells with a
 * stair and an escalator down to the concourse, benches, and the hanging
 * track signs (番線表示) in front of each stairwell. Engine-free.
 */
import type { PlatformData } from './routeData.ts';

// PLACEHOLDER(platform-stairs): stairwell size and place, drop to the
// concourse below the viaduct (not built yet).
export const STAIR_OPENING_M = 11;
export const STAIR_WELL_WIDTH_M = 4.0;
export const STAIR_DROP_M = 5.0;
/** Stairwell entries this far from the platform start and end (two per platform). */
const STAIR_ENTRY_FROM_END_M = 75;

// PLACEHOLDER(platform-benches): benches back to back on the centreline.
export const BENCH_LENGTH_M = 1.8;
const BENCH_EVERY_BAYS = 3;
const BENCH_CLEAR_OF_STAIRS_M = 3;

// PLACEHOLDER(track-sign): hanging track sign in front of each stairwell, over the walkway.
export const TRACK_SIGN_BEFORE_STAIRS_M = 2.5;
export const TRACK_SIGN_FROM_EDGE_M = 1.8;

export interface Stairwell {
  /** Opening along s. */
  s0: number;
  s1: number;
  /** s of the top step (the end people walk in), and the way down along s. */
  entry: number;
  down: 1 | -1;
  /** Lateral centre and width of the well. */
  centre: number;
  width: number;
}

export function stairwells(p: PlatformData): Stairwell[] {
  const centre = (p.left + p.right) / 2;
  const a = p.s0 + STAIR_ENTRY_FROM_END_M;
  const b = p.s1 - STAIR_ENTRY_FROM_END_M;
  return [
    { s0: a - STAIR_OPENING_M, s1: a, entry: a, down: -1, centre, width: STAIR_WELL_WIDTH_M },
    { s0: b, s1: b + STAIR_OPENING_M, entry: b, down: 1, centre, width: STAIR_WELL_WIDTH_M },
  ];
}

/** True when s lies within `margin` of a stairwell opening of the platform. */
export function nearStairs(p: PlatformData, s: number, margin: number): boolean {
  return stairwells(p).some((w) => s > w.s0 - margin && s < w.s1 + margin);
}

/**
 * Bench pairs (back to back, on the platform centreline) as s of their middle:
 * in every BENCH_EVERY_BAYS-th column bay that is clear of the stairwells.
 */
export function benches(p: PlatformData, columnGrid: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 0; i + 1 < columnGrid.length; i += BENCH_EVERY_BAYS) {
    const s = (columnGrid[i]! + columnGrid[i + 1]!) / 2;
    if (!nearStairs(p, s, BENCH_CLEAR_OF_STAIRS_M + BENCH_LENGTH_M / 2)) out.push(s);
  }
  return out;
}

/** Track signs of the platform: s in front of each stairwell, one over each edge's walkway. */
export function trackSignSpots(p: PlatformData): { s: number; side: 1 | -1; lateral: number }[] {
  const out: { s: number; side: 1 | -1; lateral: number }[] = [];
  for (const w of stairwells(p)) {
    const s = w.entry - w.down * TRACK_SIGN_BEFORE_STAIRS_M;
    out.push({ s, side: 1, lateral: p.left - TRACK_SIGN_FROM_EDGE_M }, { s, side: -1, lateral: p.right + TRACK_SIGN_FROM_EDGE_M });
  }
  return out;
}
