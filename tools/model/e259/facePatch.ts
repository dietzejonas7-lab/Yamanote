/** Surface patches laid on the E259 face z = zOf(x, y): paint fields, glass, lamps. */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';

export type FaceZ = (x: number, y: number) => number;

/** Rows of heights `ys`, columns from x0(y) to x1(y), `lift` m in front of the face. */
export function facePatch(ys: number[], x0: (y: number) => number, x1: (y: number) => number, cols: number, zOf: FaceZ, lift = 0): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  ys.forEach((y, j) => {
    for (let i = 0; i <= cols; i++) {
      const x = x0(y) + ((x1(y) - x0(y)) * i) / cols;
      pos.push(x, y, zOf(x, y) + lift);
      if (i < cols && j < ys.length - 1) {
        const a = j * (cols + 1) + i;
        const c = a + cols + 1;
        index.push(a, a + 1, c + 1, a, c + 1, c);
      }
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Heights from y0 to y1 with every step ≤ `step`, including the given ones in between. */
export function rows(y0: number, y1: number, step: number, extra: number[] = []): number[] {
  const n = Math.max(1, Math.ceil((y1 - y0) / step));
  const ys = Array.from({ length: n + 1 }, (_, i) => y0 + ((y1 - y0) * i) / n);
  return [...new Set([...ys, ...extra.filter((y) => y > y0 && y < y1)])].sort((a, b) => a - b);
}

export const at = (x: number) => (): number => x;

/** Upright superellipse (exponent n: 2 ellipse, higher a rounded rectangle) on the face. */
export function blob(parts: Parts, material: MaterialName, xc: number, yc: number, a: number, b: number, zOf: FaceZ, lift: number, n = 2): void {
  const half = (y: number) => a * Math.max(0, 1 - Math.abs((y - yc) / b) ** n) ** (1 / n);
  parts.add(material, facePatch(rows(yc - b, yc + b, 0.02), (y) => xc - half(y), (y) => xc + half(y), 8, zOf, lift));
}

/** Left and right edge of a convex polygon (x, y) at height y. */
export function spanOf(poly: Pt[]): (y: number) => [number, number] {
  const ys = poly.map(([, y]) => y);
  const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
  return (yIn) => {
    const y = Math.min(hi - 1e-6, Math.max(lo + 1e-6, yIn));
    const xs: number[] = [];
    poly.forEach(([xa, ya], i) => {
      const [xb, yb] = poly[(i + 1) % poly.length]!;
      if ((y - ya) * (y - yb) <= 0 && ya !== yb) xs.push(xa + ((xb - xa) * (y - ya)) / (yb - ya));
    });
    return [Math.min(...xs), Math.max(...xs)];
  };
}
