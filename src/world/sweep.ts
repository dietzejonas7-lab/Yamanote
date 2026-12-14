/**
 * Sweeps a cross-section profile along the track (rails, deck, later walls).
 * Produces plain typed arrays so it stays testable without WebGL.
 *
 * Profile points are (lateral, up) in metres; lateral is positive to the
 * left of the direction of travel. Faces point outwards when the profile runs
 * clockwise as seen looking along +s, e.g. a box: bottom-right → bottom-left
 * → top-left → top-right → bottom-right (see boxProfile). Each profile
 * segment becomes a flat-shaded strip.
 */
import type { TrackPath, TrackSample } from './trackPath.ts';

export type Profile = readonly (readonly [lateral: number, up: number])[];

export interface SweepGeometry {
  positions: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
}

/** Arc-length stations from s0 to s1 (inclusive) at most `step` apart. */
export function stations(s0: number, s1: number, step: number): number[] {
  const n = Math.max(1, Math.ceil((s1 - s0) / step - 1e-9));
  return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n);
}

export function sweepProfile(
  path: TrackPath,
  s0: number,
  s1: number,
  step: number,
  profileAt: Profile | ((s: number) => Profile),
  origin: { x: number; y: number; z: number },
): SweepGeometry {
  const ss = stations(s0, s1, step);
  // A profile per station (same point count) gives e.g. a deck of varying width.
  const profiles = ss.map((s) => (typeof profileAt === 'function' ? profileAt(s) : profileAt));
  const segs = profiles[0]!.length - 1;
  const vertsPerStrip = ss.length * 2;
  const positions = new Float32Array(segs * vertsPerStrip * 3);
  const normals = new Float32Array(segs * vertsPerStrip * 3);
  const indices = new Uint32Array(segs * (ss.length - 1) * 6);
  const smp: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  let v = 0;
  let t = 0;
  for (let k = 0; k < segs; k++) {
    const base = v;
    ss.forEach((s, j) => {
      const profile = profiles[j]!;
      const [la, ha] = profile[k]!;
      const [lb, hb] = profile[k + 1]!;
      // Outward normal of the segment in the (lateral, up) plane.
      const nl0 = hb - ha;
      const nh0 = -(lb - la);
      const nlen = Math.hypot(nl0, nh0) || 1;
      const nl = nl0 / nlen;
      const nh = nh0 / nlen;
      path.sample(s, smp);
      // Left normal of the heading in x/z (z = south): (dz, -dx).
      const lx = smp.dz;
      const lz = -smp.dx;
      for (const [l, h] of [[la, ha], [lb, hb]] as const) {
        positions[v * 3] = smp.x + lx * l - origin.x;
        positions[v * 3 + 1] = smp.y + h - origin.y;
        positions[v * 3 + 2] = smp.z + lz * l - origin.z;
        normals[v * 3] = lx * nl;
        normals[v * 3 + 1] = nh;
        normals[v * 3 + 2] = lz * nl;
        v++;
      }
    });
    for (let i = 0; i < ss.length - 1; i++) {
      const a0 = base + i * 2;
      const b0 = a0 + 1;
      const a1 = a0 + 2;
      const b1 = a0 + 3;
      indices.set([a0, b0, a1, b0, b1, a1], t);
      t += 6;
    }
  }
  return { positions, normals, indices };
}

/** Closed box profile (width across the track, top and bottom heights). */
export function boxProfile(centreLateral: number, width: number, top: number, bottom: number): Profile {
  const l = centreLateral + width / 2;
  const r = centreLateral - width / 2;
  return [
    [r, bottom],
    [l, bottom],
    [l, top],
    [r, top],
    [r, bottom],
  ];
}
