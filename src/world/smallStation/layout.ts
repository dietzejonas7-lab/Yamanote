/**
 * Small station kit (side platforms of a main-line stop, in the style of the
 * user's mod pictures, 18.12.2026): where things go on each platform.
 * Engine-free. Positions across a platform are `u`, metres from the edge at
 * the track (0) to the back (width); along it our s.
 */
import type { PlatformData, SideTrack, TrackLine } from '../routeData.ts';
import { offsetAt } from '../sideTracks.ts';
import { PLATFORM_EDGE_OFFSET_M } from '../trackConstants.ts';

// PLACEHOLDER(small-station): sizes read off the mod pictures by eye (±20 %).
/** Edge stones (coping), tactile strip and concrete band from the edge inwards. */
export const COPING_M = 0.5;
export const TACTILE_M = 0.4;
export const BAND_M = 0.3;
/** The edge slab overhangs a recess this deep, carried by piers. */
export const RECESS_M = 0.7;
export const SLAB_THICKNESS_M = 0.25;
export const PIER_SPACING_M = 4;
/** Back kerb under the fence. */
export const KERB_M = 0.4;
/** Canopy: uncovered platform ends, portal frame spacing, the two columns of a frame either side of the middle. */
export const CANOPY_END_GAP_M = 30;
export const FRAME_SPACING_M = 7;
export const COLUMN_HALF_GAP_M = 1.2;
/** Roof eaves beyond the platform edge and back; heights above the platform surface. */
export const EAVE_OVERHANG_M = 0.4;
export const EAVE_HEIGHT_M = 3.25;
export const RIDGE_HEIGHT_M = 3.75;
export const FENCE_POST_SPACING_M = 2.5;
export const FENCE_HEIGHT_M = 1.25;

export interface SmallPlatform {
  platform: PlatformData;
  /** +1: the track runs along the platform's left edge, −1: along its right. */
  side: 1 | -1;
  /** Lateral offset of the edge at the track. */
  edge: number;
  width: number;
  /** Trains at this platform run towards increasing s. */
  forward: boolean;
}

/** The platforms of a small station with the side their track is on (the one of `line` at an edge). */
export function smallPlatforms(platforms: readonly PlatformData[], sideTracks: readonly SideTrack[], line: TrackLine): SmallPlatform[] {
  return platforms.map((p) => {
    const mid = (p.s0 + p.s1) / 2;
    const at = (o: number) => sideTracks.find((t) => t.line === line && Math.abs((offsetAt(t, mid) ?? Infinity) - o) < 0.01);
    const left = at(p.left + PLATFORM_EDGE_OFFSET_M);
    const track = left ?? at(p.right - PLATFORM_EDGE_OFFSET_M);
    if (!track) throw new Error(`${p.id}: no ${line} track at its edges`);
    const side: 1 | -1 = left ? 1 : -1;
    return { platform: p, side, edge: side === 1 ? p.left : p.right, width: p.left - p.right, forward: track.forward };
  });
}

/** Lateral offset of the point `u` metres in from the track edge. */
export function lateralAt(sp: SmallPlatform, u: number): number {
  return sp.edge - sp.side * u;
}

/** Evenly spaced positions from a to b (both included), about `spacing` apart. */
export function spaced(a: number, b: number, spacing: number): number[] {
  const n = Math.max(1, Math.round((b - a) / spacing));
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
}

export interface SmallCanopy {
  s0: number;
  s1: number;
  /** s of the portal frames. */
  frames: number[];
}

export function smallCanopy(p: PlatformData): SmallCanopy {
  const s0 = p.s0 + CANOPY_END_GAP_M;
  const s1 = p.s1 - CANOPY_END_GAP_M;
  return { s0, s1, frames: spaced(s0 + 1, s1 - 1, FRAME_SPACING_M) };
}
