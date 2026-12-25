/**
 * Railway land: the strip round every track up to its fence, as lateral
 * intervals per metre of our s. Tracks closer together than a city lot merge
 * into one strip. Beyond the ends of the line the tracks there are carried on
 * straight, so the city leaves room for the line to grow. Engine-free.
 */
import type { SideTrack } from '../routeData.ts';
import { offsetAt, sideTrackEnd } from '../sideTracks.ts';

// PLACEHOLDER(railway-land): typical values, not from a source.
/** Fence from the centre of the outermost track (ballast shoulder, walkway). */
export const FENCE_FROM_TRACK_M = 4.5;
/** Strips of railway land closer than this merge (no room for a lot and a street). */
export const MIN_GAP_M = 12;

export interface Interval {
  lo: number;
  hi: number;
}

export interface RailwayLand {
  readonly sMin: number;
  readonly sMax: number;
  /** Railway land at s, sorted by lateral offset. */
  at(s: number): readonly Interval[];
}

/** Offset of a track at s, carried on straight beyond the line's ends; undefined where it does not run. */
function extendedOffset(t: SideTrack, s: number, length: number): number | undefined {
  if (s < 0) return t.s0 <= 0 ? t.offsets[0] : undefined;
  if (s > length) return sideTrackEnd(t) >= length ? t.offsets[t.offsets.length - 1] : undefined;
  return offsetAt(t, s);
}

/** Merges intervals (sorted by lo) that overlap or lie closer than `gap`. */
export function mergeIntervals(list: Interval[], gap: number): Interval[] {
  list.sort((a, b) => a.lo - b.lo);
  const out: Interval[] = [];
  for (const iv of list) {
    const last = out[out.length - 1];
    if (last && iv.lo - last.hi < gap) last.hi = Math.max(last.hi, iv.hi);
    else out.push({ ...iv });
  }
  return out;
}

export function createRailwayLand(sideTracks: readonly SideTrack[], length: number, sMin: number, sMax: number): RailwayLand {
  const first = Math.floor(sMin);
  const count = Math.ceil(sMax) - first + 1;
  const table: Interval[][] = [];
  for (let k = 0; k < count; k++) {
    const s = first + k;
    const bands: Interval[] = [{ lo: -FENCE_FROM_TRACK_M, hi: FENCE_FROM_TRACK_M }];
    for (const t of sideTracks) {
      const o = extendedOffset(t, s, length);
      if (o === undefined) continue;
      const a = extendedOffset(t, s - 1, length) ?? o;
      const b = extendedOffset(t, s + 1, length) ?? o;
      // Measured square to the track: a track crossing our lateral axis at a slant needs more room.
      const half = FENCE_FROM_TRACK_M * Math.hypot(1, (b - a) / 2);
      bands.push({ lo: o - half, hi: o + half });
    }
    table.push(mergeIntervals(bands, MIN_GAP_M));
  }
  return {
    sMin: first,
    sMax: first + count - 1,
    at(s) {
      const k = Math.max(0, Math.min(count - 1, Math.round(s - first)));
      return table[k]!;
    },
  };
}

/** The lateral range of the railway land that holds our own track at s. */
export function ownStrip(land: RailwayLand, s: number): Interval {
  return land.at(s).find((iv) => iv.lo <= 0 && iv.hi >= 0) ?? { lo: -FENCE_FROM_TRACK_M, hi: FENCE_FROM_TRACK_M };
}

/** `ranges` minus `cuts` (both sorted, non-overlapping within themselves). */
export function subtractIntervals(ranges: readonly Interval[], cuts: readonly Interval[]): Interval[] {
  let out = ranges.map((r) => ({ ...r }));
  for (const c of cuts) {
    const next: Interval[] = [];
    for (const r of out) {
      if (c.hi <= r.lo || c.lo >= r.hi) {
        next.push(r);
        continue;
      }
      if (c.lo > r.lo) next.push({ lo: r.lo, hi: c.lo });
      if (c.hi < r.hi) next.push({ lo: c.hi, hi: r.hi });
    }
    out = next;
  }
  return out;
}
