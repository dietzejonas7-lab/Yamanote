/**
 * Small station kit, access: an underpass below the tracks, a stair down
 * into it from the middle of each platform, and a tiled plaza at ground level
 * behind the first platform with two covered stairs down into the underpass
 * (as in the user's mod pictures, 18.12.2026). Engine-free.
 */
import { GROUND_BELOW_RAIL_M, PLATFORM_HEIGHT_M } from '../trackConstants.ts';
import { lateralAt, type SmallPlatform } from './layout.ts';

// PLACEHOLDER(small-station-access): sizes by eye from the mod pictures and usual stair rules.
/** Underpass floor below our rail level, clear height and width (along s). */
export const UNDERPASS_FLOOR_M = -4.1;
export const UNDERPASS_HEIGHT_M = 2.6;
export const UNDERPASS_WIDTH_M = 3;
/** Middle of the underpass after the platform start. */
export const UNDERPASS_AT_M = 45;
export const STAIR_INNER_M = 1.7;
export const SHAFT_WALL_M = 0.15;
export const TREAD_M = 0.3;
export const MAX_RISER_M = 0.17;
export const TOP_LANDING_M = 0.6;
export const BOTTOM_LANDING_M = 0.3;
/** Plaza behind the first platform: width, length either side of the underpass, rise above the ground. */
export const PLAZA_WIDTH_M = 7;
export const PLAZA_HALF_LENGTH_M = 25;
export const PLAZA_RISE_M = 0.15;
/** Middle of the plaza stairs from the platform's back wall. */
export const PLAZA_STAIR_FROM_WALL_M = 3.3;

export const PLAZA_TOP_M = -GROUND_BELOW_RAIL_M + PLAZA_RISE_M;
/** Half width of a stair shaft including its walls. */
export const SHAFT_HALF_M = STAIR_INNER_M / 2 + SHAFT_WALL_M;

export interface Flight {
  where: 'platform' | 'plaza';
  /** Lateral offset of the stair's middle. */
  centre: number;
  /** s at the top of the stair (entry) and where it meets the underpass. */
  entry: number;
  end: number;
  /** +1: goes down towards increasing s. */
  down: 1 | -1;
  top: number;
  steps: number;
  riser: number;
}

export interface Plaza {
  s0: number;
  s1: number;
  /** Lateral offsets of the side at the platform wall and the outer side. */
  inner: number;
  outer: number;
  /** +1 if the outer side has the larger offset. */
  out: 1 | -1;
}

export interface Underpass {
  /** s of its middle; lateral offsets of its two (inner) ends. */
  s: number;
  from: number;
  to: number;
  flights: Flight[];
  plaza: Plaza;
}

function flight(where: Flight['where'], centre: number, top: number, sU: number, from: 1 | -1): Flight {
  const steps = Math.ceil((top - UNDERPASS_FLOOR_M) / MAX_RISER_M - 1e-9);
  const length = TOP_LANDING_M + steps * TREAD_M + BOTTOM_LANDING_M;
  const end = sU + (from * UNDERPASS_WIDTH_M) / 2;
  return { where, centre, entry: end + from * length, end, down: from === 1 ? -1 : 1, top, steps, riser: (top - UNDERPASS_FLOOR_M) / steps };
}

/** Underpass of a small station; the plaza lies behind the first platform. */
export function smallAccess(platforms: readonly SmallPlatform[]): Underpass {
  const first = platforms[0]!;
  const sU = Math.min(...platforms.map((sp) => sp.platform.s0)) + UNDERPASS_AT_M;
  const flights = platforms.map((sp) => flight('platform', lateralAt(sp, sp.width / 2), PLATFORM_HEIGHT_M, sU, 1));
  const inner = lateralAt(first, first.width);
  const out = first.side === 1 ? -1 : 1;
  const plazaStair = inner + out * PLAZA_STAIR_FROM_WALL_M;
  flights.push(flight('plaza', plazaStair, PLAZA_TOP_M, sU, -1), flight('plaza', plazaStair, PLAZA_TOP_M, sU, 1));
  const centres = flights.map((f) => f.centre);
  return {
    s: sU,
    from: Math.min(...centres) - SHAFT_HALF_M,
    to: Math.max(...centres) + SHAFT_HALF_M,
    flights,
    plaza: { s0: sU - PLAZA_HALF_LENGTH_M, s1: sU + PLAZA_HALF_LENGTH_M, inner, outer: inner + out * PLAZA_WIDTH_M, out },
  };
}

export interface Rect {
  s0: number;
  s1: number;
  /** Lateral offsets, l0 < l1. */
  l0: number;
  l1: number;
}

/** The opening of a stair shaft (walls included). */
export function shaftRect(f: Flight): Rect {
  return { s0: Math.min(f.entry, f.end), s1: Math.max(f.entry, f.end), l0: f.centre - SHAFT_HALF_M, l1: f.centre + SHAFT_HALF_M };
}

/** A rectangle cut into pieces that leave out the holes (pieces of a grid through all hole edges). */
export function cutRect(r: Rect, holes: readonly Rect[]): Rect[] {
  const inside = holes.filter((h) => h.s0 < r.s1 && h.s1 > r.s0 && h.l0 < r.l1 && h.l1 > r.l0);
  const cuts = (a: number, b: number, k: (h: Rect) => [number, number]) =>
    [...new Set([a, b, ...inside.flatMap(k).filter((v) => v > a && v < b)])].sort((x, y) => x - y);
  const ss = cuts(r.s0, r.s1, (h) => [h.s0, h.s1]);
  const ls = cuts(r.l0, r.l1, (h) => [h.l0, h.l1]);
  const out: Rect[] = [];
  for (let i = 0; i + 1 < ss.length; i++) {
    for (let j = 0; j + 1 < ls.length; j++) {
      const c = { s0: ss[i]!, s1: ss[i + 1]!, l0: ls[j]!, l1: ls[j + 1]! };
      const ms = (c.s0 + c.s1) / 2;
      const ml = (c.l0 + c.l1) / 2;
      if (!inside.some((h) => ms > h.s0 && ms < h.s1 && ml > h.l0 && ml < h.l1)) out.push(c);
    }
  }
  return out;
}
