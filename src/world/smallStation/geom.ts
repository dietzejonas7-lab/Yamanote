/**
 * Small station kit: geometry helpers in platform coordinates (u metres in
 * from the track edge, y above our rail level), on top of the sweep and box
 * helpers of the station kit.
 */
import { Mesh, type BufferGeometry, type Material, type Matrix4 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxAt } from '../kitBoxes.ts';
import type { Profile } from '../sweep.ts';
import type { TrackPath } from '../trackPath.ts';
import { lateralAt, type SmallPlatform } from './layout.ts';

export const ORIGIN = { x: 0, y: 0, z: 0 };

export type UPoint = readonly [u: number, y: number];

/** Closed sweep profile through the points, wound so its faces look outwards. */
export function closedProfile(sp: SmallPlatform, pts: readonly UPoint[]): Profile {
  const p = pts.map(([u, y]) => [lateralAt(sp, u), y] as const);
  let area = 0;
  p.forEach(([l, h], i) => {
    const [l2, h2] = p[(i + 1) % p.length]!;
    area += l * h2 - l2 * h;
  });
  if (area < 0) p.reverse();
  return [...p, p[0]!];
}

/** Closed box profile across u0..u1 and y0..y1. */
export function boxU(sp: SmallPlatform, u0: number, u1: number, y0: number, y1: number): Profile {
  return closedProfile(sp, [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]);
}

/** Ends of a ribbon from u0 to u1 whose face looks up (see src/world/ribbon.ts). */
export function upward(sp: SmallPlatform, [u0, y0]: UPoint, [u1, y1]: UPoint): [readonly [number, number], readonly [number, number]] {
  const a = [lateralAt(sp, u0), y0] as const;
  const b = [lateralAt(sp, u1), y1] as const;
  return a[0] > b[0] ? [a, b] : [b, a];
}

/** A straight member across the platform at s between two points (depth along s). */
export function member(path: TrackPath, s: number, sp: SmallPlatform, a: UPoint, b: UPoint, thick: number, depth: number): Matrix4 {
  const la = lateralAt(sp, a[0]);
  const lb = lateralAt(sp, b[0]);
  const roll = Math.atan2(b[1] - a[1], lb - la);
  return boxAt(path, s, (la + lb) / 2, (a[1] + b[1]) / 2, [Math.hypot(lb - la, b[1] - a[1]), thick, depth], roll);
}

/** Points along a quadratic Bézier curve (for curved braces). */
export function bezier(a: UPoint, c: UPoint, b: UPoint, segments: number): UPoint[] {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const k = 1 - t;
    return [k * k * a[0] + 2 * k * t * c[0] + t * t * b[0], k * k * a[1] + 2 * k * t * c[1] + t * t * b[1]] as const;
  });
}

/** One mesh from several geometries with the same attributes (fewer draw calls). */
export function mergedMesh(geometries: BufferGeometry[], material: Material): Mesh {
  const mesh = new Mesh(geometries.length === 1 ? geometries[0]! : mergeGeometries(geometries), material);
  if (geometries.length > 1) for (const g of geometries) g.dispose();
  return mesh;
}
