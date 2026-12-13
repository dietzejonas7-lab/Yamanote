/**
 * Flat parts on the vertical car sides: wall panels with openings, recessed
 * glass, reveals, door leaves. Points are (z, y) in model metres; `side` is
 * +1 for the +x side and −1 for the −x side.
 */
import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three';
import type { Pt } from './profile.ts';

export type Side = 1 | -1;

function toShape(pts: Pt[], side: Side): Shape {
  // Local shape x runs along −z on the +x side and along +z on the −x side,
  // so that the shape's +z normal turns outwards after the rotation below.
  return new Shape(pts.map(([z, y]) => new Vector2(side > 0 ? -z : z, y)));
}

/** Flat polygon (with holes) in the plane |x| = `x`, facing outwards. */
export function sideFlat(pts: Pt[], side: Side, x: number, holes: Pt[][] = []): BufferGeometry {
  const shape = toShape(pts, side);
  for (const h of holes) shape.holes.push(toShape(h, side));
  const g = new ShapeGeometry(shape);
  g.deleteAttribute('uv');
  g.rotateY((side * Math.PI) / 2);
  g.translate(side * x, 0, 0);
  return g;
}

function centroid(pts: Pt[]): Pt {
  let z = 0;
  let y = 0;
  for (const p of pts) {
    z += p[0];
    y += p[1];
  }
  return [z / pts.length, y / pts.length];
}

/**
 * The inner faces of an opening: a strip along `outline` from |x| = `x`
 * (a constant, or a function of the height) inwards by `depth`, facing the
 * middle of the opening.
 */
export function reveal(outline: Pt[], side: Side, x: number | ((y: number) => number), depth: number): BufferGeometry {
  const xOf = typeof x === 'number' ? () => x : x;
  const pos: number[] = [];
  for (const [z, y] of outline) pos.push(side * xOf(y), y, z, side * (xOf(y) - depth), y, z);
  const n = outline.length;
  const index: number[] = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    index.push(2 * i, 2 * j, 2 * j + 1, 2 * i, 2 * j + 1, 2 * i + 1);
  }
  // Normal of the first quad: (P1 − P0) × (Q0 − P0), compared with the way
  // to the middle of the opening.
  const [z0, y0] = outline[0]!;
  const [z1, y1] = outline[1]!;
  const ex = 0;
  const ey = y1 - y0;
  const ez = z1 - z0;
  const fx = -side * depth;
  const ny = ez * fx - ex * 0;
  const nz = ex * 0 - ey * fx;
  const [cz, cy] = centroid(outline);
  if (ny * (cy - y0) + nz * (cz - z0) < 0) {
    for (let i = 0; i < index.length; i += 3) {
      const t = index[i + 1]!;
      index[i + 1] = index[i + 2]!;
      index[i + 2] = t;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Outline grown (or shrunk, negative `d`) from its centroid, for overlaps. */
export function grow(pts: Pt[], d: number): Pt[] {
  let zMin = Infinity;
  let zMax = -Infinity;
  let yMin = Infinity;
  let yMax = -Infinity;
  for (const [z, y] of pts) {
    zMin = Math.min(zMin, z);
    zMax = Math.max(zMax, z);
    yMin = Math.min(yMin, y);
    yMax = Math.max(yMax, y);
  }
  const cz = (zMin + zMax) / 2;
  const cy = (yMin + yMax) / 2;
  const sz = (zMax - zMin + 2 * d) / (zMax - zMin);
  const sy = (yMax - yMin + 2 * d) / (yMax - yMin);
  return pts.map(([z, y]): Pt => [cz + (z - cz) * sz, cy + (y - cy) * sy]);
}

/** Outline with extra points on every edge longer than `step`. */
export function subdivide(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]!;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return out;
}
