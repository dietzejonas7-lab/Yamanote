/**
 * Land the city may use at each s: the city's lateral ranges, minus the
 * railway land and the areas left out, cut at the frame's ownership limit
 * (so nothing is laid out twice inside a curve). Engine-free.
 */
import type { CityFrame } from './cityFrame.ts';
import { stretchAt } from './cityFrame.ts';
import { cityRanges, type CityPlan } from './cityPlan.ts';
import { subtractIntervals, type Interval, type RailwayLand } from './railwayLand.ts';

/** Lots are tested at most this far apart along s. */
const TEST_STEP_M = 8;
/** Inside a curve a lot's inner corner must keep at least this share of its length. */
export const MIN_STRETCH = 0.35;
/** Margin kept to the ownership limit. */
const OWNED_MARGIN = 0.98;

export interface CityLand {
  readonly plan: CityPlan;
  readonly frame: CityFrame;
  readonly railway: RailwayLand;
  /** Free lateral intervals at s (rounded to whole metres of s). */
  free(s: number): readonly Interval[];
  /** Whether the frame rectangle s ∈ [sa, sb], lateral ∈ [l0, l1] lies on free land. */
  isFree(sa: number, sb: number, l0: number, l1: number): boolean;
}

export function createCityLand(plan: CityPlan, frame: CityFrame, railway: RailwayLand): CityLand {
  const cache = new Map<number, Interval[]>();
  const free = (s: number): Interval[] => {
    const k = Math.round(s);
    let v = cache.get(k);
    if (v) return v;
    const owned = { lo: -frame.ownedLimit(k, -1) * OWNED_MARGIN, hi: frame.ownedLimit(k, 1) * OWNED_MARGIN };
    const ranges = cityRanges(plan, k)
      .map((r) => ({ lo: Math.max(r.lo, owned.lo), hi: Math.min(r.hi, owned.hi) }))
      .filter((r) => r.hi > r.lo);
    const cuts = plan.exclusions
      .filter((e) => k >= e.s0 && k <= e.s1)
      .map((e) => ({ lo: e.l0, hi: e.l1 }))
      .sort((a, b) => a.lo - b.lo);
    v = subtractIntervals(subtractIntervals(ranges, railway.at(k)), cuts);
    cache.set(k, v);
    return v;
  };
  return {
    plan,
    frame,
    railway,
    free,
    isFree(sa, sb, l0, l1) {
      const lo = Math.min(l0, l1);
      const hi = Math.max(l0, l1);
      const n = Math.max(1, Math.ceil((sb - sa) / TEST_STEP_M));
      for (let i = 0; i <= n; i++) {
        const s = sa + ((sb - sa) * i) / n;
        if (!free(s).some((iv) => iv.lo <= lo && iv.hi >= hi)) return false;
        // Inside a curve the far side of a lot shrinks towards the curve's centre.
        if (stretchAt(frame, s, lo) < MIN_STRETCH || stretchAt(frame, s, hi) < MIN_STRETCH) return false;
      }
      return true;
    },
  };
}
