/**
 * Cross-section through the track at a given s: everything a line
 * perpendicular to the track crosses (other tracks, platform edges), ordered
 * from left to right. Used to verify the track order at the stations.
 */
import { pointAt, type P2 } from './geom.ts';

export interface LineFeature {
  label: string;
  points: P2[];
  closed?: boolean;
}

export interface Crossing {
  /** Signed distance from our centreline, positive = left of travel direction. */
  offset: number;
  label: string;
}

/** Intersection parameter u of segment a→b with the line p + t·n, returns t or undefined. */
function intersect(a: P2, b: P2, p: P2, n: P2): number | undefined {
  const ex = b.x - a.x;
  const ez = b.z - a.z;
  const den = n.x * ez - n.z * ex;
  if (Math.abs(den) < 1e-12) return undefined;
  const u = ((a.x - p.x) * n.z - (a.z - p.z) * n.x) / den;
  if (u < 0 || u > 1) return undefined;
  return ((a.x - p.x) * ez - (a.z - p.z) * ex) / den;
}

export function crossSection(
  track: readonly P2[],
  cum: readonly number[],
  s: number,
  features: readonly LineFeature[],
  halfWidth: number,
): Crossing[] {
  const p = pointAt(track, cum, s);
  const ahead = pointAt(track, cum, s + 1);
  const len = Math.hypot(ahead.x - p.x, ahead.z - p.z);
  const dir = { x: (ahead.x - p.x) / len, z: (ahead.z - p.z) / len };
  const left = { x: dir.z, z: -dir.x };
  const out: Crossing[] = [];
  for (const f of features) {
    const n = f.points.length;
    const segs = f.closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
      const t = intersect(f.points[i]!, f.points[(i + 1) % n]!, p, left);
      if (t !== undefined && Math.abs(t) <= halfWidth) out.push({ offset: t, label: f.label });
    }
  }
  return out.sort((a, b) => b.offset - a.offset);
}
