/**
 * Platform outlines in world x/z: both edges follow our track at the
 * platform's offsets, a point every EDGE_STEP_M. Plain numbers only.
 */
import type { PlatformData } from './routeData.ts';
import type { TrackPath } from './trackPath.ts';

const EDGE_STEP_M = 5;

/** True when the platform is on our left (its right edge is left of our centreline). */
export function isLeftOfUs(p: PlatformData): boolean {
  return p.right >= 0;
}

/** Closed outline (no repeated point): left edge from s0 to s1, then the right edge back. */
export function platformOutline(path: TrackPath, p: PlatformData): [number, number][] {
  const n = Math.max(1, Math.ceil((p.s1 - p.s0) / EDGE_STEP_M));
  const along = Array.from({ length: n + 1 }, (_, i) => p.s0 + ((p.s1 - p.s0) * i) / n);
  const at = (s: number, o: number): [number, number] => {
    const q = path.sample(s);
    return [q.x + q.dz * o, q.z - q.dx * o];
  };
  return [...along.map((s) => at(s, p.left)), ...along.reverse().map((s) => at(s, p.right))];
}
