/**
 * Continuous access to the processed track centreline: position and heading
 * at any s. Engine-free (plain numbers), used by world generation and camera.
 */
import type { RouteData } from './routeData.ts';

export interface TrackSample {
  x: number;
  /** Top of rail height. */
  y: number;
  z: number;
  /** Unit tangent in the x/z plane (direction of increasing s). */
  dx: number;
  dz: number;
}

export interface TrackPath {
  readonly length: number;
  /** Position and heading at s; outside [0, length] the end tangent is extended. */
  sample(s: number, out?: TrackSample): TrackSample;
}

export function createTrackPath(route: Pick<RouteData, 'x' | 'z' | 'stepM' | 'length'>): TrackPath {
  const { x, z, stepM, length } = route;
  const n = x.length;
  if (n < 2 || z.length !== n) throw new Error('route needs at least two samples');
  // Unit tangents at the samples (central differences, one-sided at the ends).
  const tx = new Float64Array(n);
  const tz = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const ex = x[b]! - x[a]!;
    const ez = z[b]! - z[a]!;
    const len = Math.hypot(ex, ez) || 1;
    tx[i] = ex / len;
    tz[i] = ez / len;
  }

  return {
    length,
    sample(s, out = { x: 0, y: 0, z: 0, dx: 0, dz: -1 }) {
      // Beyond the ends the track continues straight along the end tangent.
      const sc = Math.min(Math.max(s, 0), length);
      const beyond = s - sc;
      const i = Math.min(Math.floor(sc / stepM), n - 2);
      const s0 = i * stepM;
      const s1 = i + 1 === n - 1 ? length : s0 + stepM;
      const u = s1 > s0 ? (sc - s0) / (s1 - s0) : 0;
      out.x = x[i]! + (x[i + 1]! - x[i]!) * u;
      out.z = z[i]! + (z[i + 1]! - z[i]!) * u;
      // PLACEHOLDER(track-height): no height profile yet, top of rail is level (ground-level line).
      out.y = 0;
      const hx = tx[i]! + (tx[i + 1]! - tx[i]!) * u;
      const hz = tz[i]! + (tz[i + 1]! - tz[i]!) * u;
      const hl = Math.hypot(hx, hz) || 1;
      out.dx = hx / hl;
      out.dz = hz / hl;
      out.x += out.dx * beyond;
      out.z += out.dz * beyond;
      return out;
    },
  };
}
