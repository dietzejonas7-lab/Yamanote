/**
 * Platform outlines along the tracks of our level, from OSM, with each edge
 * along a track put at the clearance a real platform edge has. Plain numbers only.
 */
import type { PlatformData, SideTrack } from './routeData.ts';
import { trackOffsetsAt } from './sideTracks.ts';
import type { TrackPath } from './trackPath.ts';

// PLACEHOLDER(platform-height): platform top above top of rail.
export const PLATFORM_HEIGHT_M = 1.1;
// PLACEHOLDER(platform-edge-offset): platform edge from the track centreline.
// OSM puts the edges 1.0–3.2 m from the tracks, too inexact for a train to fit.
export const PLATFORM_EDGE_OFFSET_M = 1.5;
/** Outline points closer to a track than this are taken as the platform edge along it. */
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

interface OutlinePoint {
  x: number;
  z: number;
  s: number;
  offset: number;
}

function located(path: TrackPath, p: PlatformData): OutlinePoint[] {
  return p.outline.map(([x, z]) => ({ x, z, ...locate(path, x, z, p.s0 - SEARCH_MARGIN_M, p.s1 + SEARCH_MARGIN_M) }));
}

/** Offset of the platform edge for an outline point at (s, offset), if it lies along a track. */
function edgeOffset(tracks: readonly SideTrack[], s: number, offset: number): number | undefined {
  let best: number | undefined;
  for (const c of trackOffsetsAt(tracks, s)) if (best === undefined || Math.abs(offset - c) < Math.abs(offset - best)) best = c;
  if (best === undefined || Math.abs(offset - best) >= NEAR_EDGE_MAX_M) return undefined;
  return best + Math.sign(offset - best) * PLATFORM_EDGE_OFFSET_M;
}

/**
 * True for platforms that run along a track of our level (not ones crossing
 * below or above it, nor ones of tracks left out of the world).
 */
export function runsAlongTrack(path: TrackPath, p: PlatformData, tracks: readonly SideTrack[] = []): boolean {
  const pts = located(path, p);
  // Its edges must follow a built track over at least half its length.
  const along = pts.filter((q) => edgeOffset(tracks, q.s, q.offset) !== undefined).map((q) => q.s);
  if (along.length < 2 || Math.max(...along) - Math.min(...along) < (p.s1 - p.s0) / 2) return false;
  const offsets = pts.map((q) => q.offset);
  return p.s1 - p.s0 > 2 * (Math.max(...offsets) - Math.min(...offsets));
}

function pointAt(path: TrackPath, s: number, offset: number): [number, number] {
  const q = path.sample(s);
  return [q.x + q.dz * offset, q.z - q.dx * offset];
}

/**
 * Outline in world x/z with every edge that runs along a track (ours or a
 * side track) at PLATFORM_EDGE_OFFSET_M from it, following the track every
 * EDGE_STEP_M; other outline points stay as in OSM.
 */
export function platformOutline(path: TrackPath, p: PlatformData, tracks: readonly SideTrack[] = []): [number, number][] {
  const pts = located(path, p);
  const out: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i]!;
    const ea = edgeOffset(tracks, a.s, a.offset);
    if (ea === undefined) {
      out.push([a.x, a.z]);
      continue;
    }
    out.push(pointAt(path, a.s, ea));
    const b = pts[(i + 1) % pts.length]!;
    const eb = edgeOffset(tracks, b.s, b.offset);
    if (eb === undefined || Math.sign(ea) !== Math.sign(eb) || Math.abs(ea - eb) > NEAR_EDGE_MAX_M) continue;
    const n = Math.floor(Math.abs(b.s - a.s) / EDGE_STEP_M);
    for (let k = 1; k < n; k++) {
      const u = k / n;
      const s = a.s + (b.s - a.s) * u;
      const e = edgeOffset(tracks, s, a.offset + (b.offset - a.offset) * u);
      if (e !== undefined) out.push(pointAt(path, s, e));
    }
  }
  return out;
}
