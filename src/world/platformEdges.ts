/**
 * The edges of each platform with the track beside them and, at Yamanote
 * tracks, the door openings of the platform doors. Engine-free.
 *
 * Platform doors (ホームドア) open where the train's doors stop: our train and
 * the outer-loop trains stop centred on the platform like ours does
 * (src/world/stopPositions.ts), each in its own direction.
 */
import { TRAIN_LENGTH_M } from '../sim/e235.ts';
import { trainDoorCentresFromFront } from '../sim/e235Doors.ts';
import type { PlatformData, RouteData } from './routeData.ts';
import { offsetAt } from './sideTracks.ts';
import { STOP_MARGIN_M } from './stopPositions.ts';
import { PLATFORM_EDGE_OFFSET_M } from './trackConstants.ts';

export interface PlatformEdge {
  platform: PlatformData;
  /** +1: the platform's left edge (track further left), −1: its right edge. */
  side: 1 | -1;
  /** Lateral offset of the edge line from our centreline. */
  offset: number;
  yamanote: boolean;
  /**
   * Trains stop here. False at the back of a side platform, where a line
   * runs past without a stop (a fence later, no tactile strip).
   */
  served: boolean;
  /** Our direction of travel on the track along this edge. */
  forward: boolean;
  /** s of the train door centres at this edge (Yamanote edges only), increasing. */
  doors: number[];
}

/** Front of a train stopped at the platform, running forward (increasing s) or back. */
export function trainFrontAt(p: PlatformData, forward: boolean): number {
  const mid = (p.s0 + p.s1) / 2;
  return forward ? Math.min(mid + TRAIN_LENGTH_M / 2, p.s1 - STOP_MARGIN_M) : Math.max(mid - TRAIN_LENGTH_M / 2, p.s0 + STOP_MARGIN_M);
}

export function platformEdges(route: Pick<RouteData, 'platforms' | 'sideTracks'>): PlatformEdge[] {
  const fromFront = trainDoorCentresFromFront();
  const out: PlatformEdge[] = [];
  for (const p of route.platforms) {
    const mid = (p.s0 + p.s1) / 2;
    const tracks = [
      { offset: 0, line: 'yamanote' as const, forward: true },
      ...route.sideTracks.map((t) => ({ offset: offsetAt(t, mid), line: t.line, forward: t.forward })),
    ];
    const trackCount = p.tracks.split(';').length;
    const found: PlatformEdge[] = [];
    for (const side of [1, -1] as const) {
      const offset = side === 1 ? p.left : p.right;
      const track = tracks.find((t) => t.offset !== undefined && Math.abs(t.offset - (offset + side * PLATFORM_EDGE_OFFSET_M)) < 0.01);
      if (!track) continue; // back of a side platform
      const yamanote = track.line === 'yamanote';
      const front = trainFrontAt(p, track.forward);
      const doors = yamanote ? fromFront.map((d) => (track.forward ? front - d : front + d)).sort((a, b) => a - b) : [];
      found.push({ platform: p, side, offset, yamanote, served: true, forward: track.forward, doors });
    }
    // A side platform (one track number) serves only its Yamanote edge.
    if (trackCount < found.length) for (const e of found) e.served = e.yamanote;
    for (const e of found) if (!e.served) e.doors = [];
    out.push(...found);
  }
  return out;
}

// PLACEHOLDER(platform-doors): opening width and the housing run past the
// end doors; JR East hip-high platform doors, values not yet from a source.
export const PSD_OPENING_M = 2.0;
const PSD_END_RUN_M = 3.0;

/** Along one edge: fixed housings and door openings as [s0, s1] runs, in order. */
export function platformDoorLayout(edge: PlatformEdge): { housings: [number, number][]; openings: [number, number][] } {
  const housings: [number, number][] = [];
  const openings: [number, number][] = [];
  if (edge.doors.length === 0) return { housings, openings };
  const p = edge.platform;
  let s = Math.max(p.s0 + 0.5, edge.doors[0]! - PSD_OPENING_M / 2 - PSD_END_RUN_M);
  for (const d of edge.doors) {
    housings.push([s, d - PSD_OPENING_M / 2]);
    openings.push([d - PSD_OPENING_M / 2, d + PSD_OPENING_M / 2]);
    s = d + PSD_OPENING_M / 2;
  }
  housings.push([s, Math.min(p.s1 - 0.5, s + PSD_END_RUN_M)]);
  return { housings, openings };
}
