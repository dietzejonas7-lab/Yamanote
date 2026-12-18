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

/**
 * Bed profile (ballast): flat top, sloped shoulders down to `bottom`, no
 * bottom face (it lies on the ground). `slope` is the run per metre of fall.
 */
export function bedProfile(halfTop: number, top: number, bottom: number, slope: number): Profile {
  const run = (top - bottom) * slope;
  return [
    [halfTop + run, bottom],
    [halfTop, top],
    [-halfTop, top],
    [-halfTop - run, bottom],
  ];
}

/**
 * Flat cap closing a convex profile at s where a swept body ends: facing −1
 * looks back along the track (start), +1 ahead (end).
 */
export function capProfile(
  path: TrackPath,
  s: number,
  profile: Profile,
  facing: 1 | -1,
  origin: { x: number; y: number; z: number },
): SweepGeometry {
  const pts = profile.slice();
  const first = pts[0]!;
  const last = pts[pts.length - 1]!;
  if (pts.length > 1 && first[0] === last[0] && first[1] === last[1]) pts.pop();
  const smp: TrackSample = { x: 0, y: 0, z: 0, dx: 0, dz: -1 };
  path.sample(s, smp);
  const lx = smp.dz;
  const lz = -smp.dx;
  const positions = new Float32Array(pts.length * 3);
  const normals = new Float32Array(pts.length * 3);
  pts.forEach(([l, h], i) => {
    positions.set([smp.x + lx * l - origin.x, smp.y + h - origin.y, smp.z + lz * l - origin.z], i * 3);
    normals.set([facing * smp.dx, 0, facing * smp.dz], i * 3);
  });
  // Fan from the first point; wound so the face looks along the cap normal.
  const p = (i: number) => [positions[i * 3]!, positions[i * 3 + 1]!, positions[i * 3 + 2]!] as const;
  const [ax, ay, az] = p(0);
  const [bx, by, bz] = p(1);
  const [cx, cy, cz] = p(2);
  const ux = bx - ax, uy = by - ay, uz = bz - az;
  const vx = cx - ax, vy = cy - ay, vz = cz - az;
  const nx = uy * vz - uz * vy;
  const nz = ux * vy - uy * vx;
  const flip = nx * facing * smp.dx + nz * facing * smp.dz < 0;
  const indices = new Uint32Array((pts.length - 2) * 3);
  for (let i = 1; i + 1 < pts.length; i++) indices.set(flip ? [0, i + 1, i] : [0, i, i + 1], (i - 1) * 3);
  return { positions, normals, indices };
}
