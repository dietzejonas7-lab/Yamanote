/**
 * Flat panels and prisms in any of the three axis planes, for the inside of
 * the cab: walls are single surfaces facing into the room.
 */
import { type BufferGeometry, Matrix4 } from 'three';
import { cap, flipFaces, loft, prism } from './loft.ts';
import type { Pt } from './profile.ts';

function area(pts: Pt[]): number {
  let a = 0;
  pts.forEach(([x, y], i) => {
    const [x1, y1] = pts[(i + 1) % pts.length]!;
    a += x * y1 - x1 * y;
  });
  return a / 2;
}

/** The polygon in counter-clockwise order. */
export function ccw(pts: Pt[]): Pt[] {
  return area(pts) >= 0 ? pts : [...pts].reverse();
}

/** Rectangle from corner (a0, b0) to (a1, b1), counter-clockwise. */
export function rect(a0: number, b0: number, a1: number, b1: number): Pt[] {
  return ccw([
    [a0, b0],
    [a1, b0],
    [a1, b1],
    [a0, b1],
  ]);
}

/** (x, y, z) → (−z, y, x): a shape drawn in (z, y) lands in the plane x = 0. */
const Z_TO_X = new Matrix4().makeRotationY(-Math.PI / 2);
/** (x, y, z) → (z, y, −x): a prism along z becomes one along x. */
const ALONG_X = new Matrix4().makeRotationY(Math.PI / 2);

/** Panel in the plane x = `x`, outline and holes in (z, y), facing ±x. */
export function planeX(x: number, facing: 1 | -1, pts: Pt[], holes: Pt[][] = []): BufferGeometry {
  return cap(pts, 0, facing > 0 ? -1 : 1, holes).applyMatrix4(Z_TO_X).translate(x, 0, 0);
}

/** Panel in the plane z = `z`, outline and holes in (x, y), facing ±z. */
export function planeZ(z: number, facing: 1 | -1, pts: Pt[], holes: Pt[][] = []): BufferGeometry {
  return cap(pts, z, facing, holes);
}

/** Panel in the plane y = `y`, outline and holes in (x, z), facing up (1) or down. */
export function planeY(y: number, facing: 1 | -1, pts: Pt[], holes: Pt[][] = []): BufferGeometry {
  const flip = (p: Pt[]): Pt[] => p.map(([x, z]) => [x, -z]);
  const g = cap(flip(pts), 0, facing, holes.map(flip));
  return g.rotateX(-Math.PI / 2).translate(0, y, 0);
}

/** Closed prism of the outline in (z, y), reaching across from x0 to x1. */
export function prismX(pts: Pt[], x0: number, x1: number): BufferGeometry[] {
  const mirrored = ccw(pts.map(([z, y]): Pt => [-z, y]));
  return prism(mirrored, x0, x1).map((g) => g.applyMatrix4(ALONG_X));
}

/** Inner faces of an opening in a wall along z: outline in (x, y), from z0 to z1. */
export function revealZ(pts: Pt[], z0: number, z1: number): BufferGeometry {
  const ring = ccw(pts);
  return flipFaces(loft([{ pts: ring, z: Math.min(z0, z1) }, { pts: ring, z: Math.max(z0, z1) }], true, 30));
}

/** Inner faces of an opening in a side wall: outline in (z, y), from x0 to x1. */
export function revealX(pts: Pt[], x0: number, x1: number): BufferGeometry {
  // Drawn in (z, y) and built along its own z, which Z_TO_X turns into −x.
  return revealZ(pts, -Math.max(x0, x1), -Math.min(x0, x1)).applyMatrix4(Z_TO_X);
}

/** Circle (polygon), counter-clockwise. */
export function circle(cx: number, cy: number, r: number, n = 16): Pt[] {
  return Array.from({ length: n }, (_, i): Pt => {
    const a = (2 * Math.PI * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}
