/**
 * Platform outlines along our track, from OSM, with the edge next to our
 * track put at the clearance a real platform edge has. Plain numbers only.
 */
import type { PlatformData } from './routeData.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(platform-height): platform top above top of rail.
export const PLATFORM_HEIGHT_M = 1.1;
// PLACEHOLDER(platform-edge-offset): platform edge from the track centreline.
// OSM puts the edges 1.0–3.2 m from our track, too inexact for a train to fit.
export const PLATFORM_EDGE_OFFSET_M = 1.5;
/** Outline points closer to our track than this are taken as the platform edge along it. */
export const NEAR_EDGE_MAX_M = 3.5;
/** The edge follows the track with a point every EDGE_STEP_M. */
const EDGE_STEP_M = 5;
/** Search margin beyond the platform's s range when projecting outline points. */
const SEARCH_MARGIN_M = 40;

export interface TrackPoint {
  /** Position along the track of the foot of the perpendicular. */
  s: number;
  /** Lateral distance, positive = left of the track in the direction of travel. */
  offset: number;
}

/** Projects a point onto the track, searching s in [from, to]. */
export function locate(path: TrackPath, x: number, z: number, from: number, to: number): TrackPoint {
  let best: TrackPoint = { s: from, offset: 0 };
  let bestAlong = Infinity;
  const q = path.sample(from);
  for (let s = from; s <= to; s += 1) {
    path.sample(s, q);
    const ex = x - q.x;
    const ez = z - q.z;
    const along = ex * q.dx + ez * q.dz;
    if (Math.abs(along) < bestAlong) {
      bestAlong = Math.abs(along);
      // left normal of (dx, dz) is (dz, −dx)
      best = { s: s + along, offset: ex * q.dz - ez * q.dx };
    }
  }
  return best;
}

/** True for platforms that run along our track (not ones crossing below or above it). */
export function runsAlongTrack(path: TrackPath, p: PlatformData): boolean {
  if (!p.adjacent) return false;
  let maxOffset = 0;
  for (const [x, z] of p.outline) {
    const t = locate(path, x, z, p.s0 - SEARCH_MARGIN_M, p.s1 + SEARCH_MARGIN_M);
    maxOffset = Math.max(maxOffset, Math.abs(t.offset));
  }
  return p.s1 - p.s0 > 2 * maxOffset;
}

function pointAt(path: TrackPath, s: number, offset: number): [number, number] {
  const q = path.sample(s);
  return [q.x + q.dz * offset, q.z - q.dx * offset];
}

/**
 * Outline in world x/z with the edge along our track at PLATFORM_EDGE_OFFSET_M,
 * following the track every EDGE_STEP_M; the far side stays as in OSM.
 */
export function platformOutline(path: TrackPath, p: PlatformData): [number, number][] {
  const sign = p.side === 'left' ? 1 : -1;
  const pts = p.outline.map(([x, z]) => {
    const t = locate(path, x, z, p.s0 - SEARCH_MARGIN_M, p.s1 + SEARCH_MARGIN_M);
    return { x, z, s: t.s, near: t.offset * sign < NEAR_EDGE_MAX_M };
  });
  const out: [number, number][] = [];
  const edge = PLATFORM_EDGE_OFFSET_M * sign;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    if (!a.near) {
      out.push([a.x, a.z]);
      continue;
    }
    out.push(pointAt(path, a.s, edge));
    const b = pts[(i + 1) % pts.length]!;
    if (!b.near) continue;
    const n = Math.floor(Math.abs(b.s - a.s) / EDGE_STEP_M);
    for (let k = 1; k < n; k++) out.push(pointAt(path, a.s + ((b.s - a.s) * k) / n, edge));
  }
  return out;
}
