/** Surfaces through cross-sections along z, flat caps and strips. */
import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry, Vector2 } from 'three';
import type { Pt } from './profile.ts';

export interface Ring {
  /** Polygon in (x, y); every ring has the same point count. */
  pts: Pt[];
  /** Place along the car; one value per point gives a skewed ring. */
  z: number | readonly number[];
}

function sharpCorners(pts: Pt[], closed: boolean, sharpDeg: number): boolean[] {
  const n = pts.length;
  const limit = Math.cos((sharpDeg * Math.PI) / 180);
  return pts.map((p, i) => {
    if (!closed && (i === 0 || i === n - 1)) return false;
    const a = pts[(i - 1 + n) % n]!;
    const b = pts[(i + 1) % n]!;
    const d1x = p[0] - a[0];
    const d1y = p[1] - a[1];
    const d2x = b[0] - p[0];
    const d2y = b[1] - p[1];
    return (d1x * d2x + d1y * d2y) / (Math.hypot(d1x, d1y) * Math.hypot(d2x, d2y)) < limit;
  });
}

/**
 * Surface through the rings (z increasing point by point). A counter-clockwise profile
 * faces outwards. Normals are smooth along the profile except at corners
 * sharper than `sharpDeg`. An open profile is not joined from its last
 * point back to its first.
 */
export function loft(rings: Ring[], closed = true, sharpDeg = 35): BufferGeometry {
  const n = rings[0]!.pts.length;
  const sharp = sharpCorners(rings[0]!.pts, closed, sharpDeg);
  const pos: number[] = [];
  const index: number[] = [];
  const ins: number[][] = [];
  const outs: number[][] = [];
  for (const ring of rings) {
    const rIn: number[] = [];
    const rOut: number[] = [];
    ring.pts.forEach(([x, y], i) => {
      const id = pos.length / 3;
      const z = typeof ring.z === 'number' ? ring.z : ring.z[i]!;
      pos.push(x, y, z);
      rIn.push(id);
      if (sharp[i]) {
        pos.push(x, y, z);
        rOut.push(id + 1);
      } else {
        rOut.push(id);
      }
    });
    ins.push(rIn);
    outs.push(rOut);
  }
  const segments = closed ? n : n - 1;
  for (let k = 0; k + 1 < rings.length; k++) {
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % n;
      const a = outs[k]![i]!;
      const b = ins[k]![j]!;
      const c = ins[k + 1]![j]!;
      const d = outs[k + 1]![i]!;
      index.push(a, b, c, a, c, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Reverses the triangles and normals of an indexed geometry. */
export function flipFaces(g: BufferGeometry): BufferGeometry {
  const index = g.index!;
  for (let i = 0; i < index.count; i += 3) {
    const b = index.getX(i + 1);
    index.setX(i + 1, index.getX(i + 2));
    index.setX(i + 2, b);
  }
  const normal = g.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) {
    normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  }
  return g;
}

function toShape(pts: Pt[]): Shape {
  return new Shape(pts.map(([x, y]) => new Vector2(x, y)));
}

/** Flat polygon (with optional holes) in the x/y plane at `z`, facing ±z. */
export function cap(pts: Pt[], z: number, facing: 1 | -1, holes: Pt[][] = []): BufferGeometry {
  const shape = toShape(pts);
  for (const h of holes) shape.holes.push(toShape(h));
  const g = new ShapeGeometry(shape);
  g.deleteAttribute('uv');
  g.translate(0, 0, z);
  return facing < 0 ? flipFaces(g) : g;
}

/** Closed prism: polygon `pts` (counter-clockwise) from z0 to z1 with both caps. */
export function prism(pts: Pt[], z0: number, z1: number): BufferGeometry[] {
  return [loft([{ pts, z: z0 }, { pts, z: z1 }]), cap(pts, z0, -1), cap(pts, z1, 1)];
}

/** Rounded rectangle, counter-clockwise, centred at (cx, cy). */
export function roundedRect(cx: number, cy: number, w: number, h: number, r: number, steps = 4): Pt[] {
  const rr = Math.min(r, w / 2, h / 2);
  const pts: Pt[] = [];
  const corners: [number, number, number][] = [
    [cx + w / 2 - rr, cy - h / 2 + rr, -Math.PI / 2],
    [cx + w / 2 - rr, cy + h / 2 - rr, 0],
    [cx - w / 2 + rr, cy + h / 2 - rr, Math.PI / 2],
    [cx - w / 2 + rr, cy - h / 2 + rr, Math.PI],
  ];
  for (const [x, y, a0] of corners) {
    if (rr <= 0) {
      pts.push([x, y]);
      continue;
    }
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((Math.PI / 2) * i) / steps;
      pts.push([x + rr * Math.cos(a), y + rr * Math.sin(a)]);
    }
  }
  return pts;
}
