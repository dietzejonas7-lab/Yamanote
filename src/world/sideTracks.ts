/**
 * The other tracks beside ours (RouteData.sideTracks) as paths and offsets.
 * Engine-free: plain numbers, used by the track chunks and the platforms.
 */
import type { SideTrack } from './routeData.ts';
import type { TrackPath, TrackSample } from './trackPath.ts';

export function sideTrackEnd(t: SideTrack): number {
  return t.s0 + t.offsets.length - 1;
}

/** Lateral offset of the side track at s (positive = left of ours), undefined outside it. */
export function offsetAt(t: SideTrack, s: number): number | undefined {
  const u = s - t.s0;
  if (u < 0 || u > t.offsets.length - 1) return undefined;
  const i = Math.min(Math.floor(u), t.offsets.length - 2);
  const a = t.offsets[i]!;
  const b = t.offsets[i + 1]!;
  return a + (b - a) * (u - i);
}

/** Offsets of all tracks at s, ours (0) first. */
export function trackOffsetsAt(tracks: readonly SideTrack[], s: number): number[] {
  const out = [0];
  for (const t of tracks) {
    const o = offsetAt(t, s);
    if (o !== undefined) out.push(o);
  }
  return out;
}

/**
 * The side track as a path parametrised by our s: position beside our
 * centreline at its offset, heading from the neighbouring metres.
 */
export function sideTrackPath(path: TrackPath, t: SideTrack): TrackPath {
  const end = sideTrackEnd(t);
  const q = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  const at = (s: number): [number, number, number] => {
    const c = Math.min(Math.max(s, t.s0), end);
    const o = offsetAt(t, c)!;
    path.sample(c, q);
    return [q.x + q.dz * o, q.y, q.z - q.dx * o];
  };
  return {
    length: path.length,
    sample(s: number, out: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 }) {
      const [ax, , az] = at(s - 0.5);
      const [bx, , bz] = at(s + 0.5);
      const [x, y, z] = at(s);
      const l = Math.hypot(bx - ax, bz - az) || 1;
      out.x = x;
      out.y = y;
      out.z = z;
      out.dx = (bx - ax) / l;
      out.dz = (bz - az) / l;
      return out;
    },
  };
}

/** Side tracks overlapping [s0, s1], each with the overlapping range. */
export function sideTracksIn(tracks: readonly SideTrack[], s0: number, s1: number): { track: SideTrack; s0: number; s1: number }[] {
  const out: { track: SideTrack; s0: number; s1: number }[] = [];
  for (const t of tracks) {
    const a = Math.max(s0, t.s0);
    const b = Math.min(s1, sideTrackEnd(t));
    if (b - a >= 1) out.push({ track: t, s0: a, s1: b });
  }
  return out;
}
