/** Upright prisms from a plan outline (x, z): bumper blocks and the lip under the E259 front. */
import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Pt } from '../profile.ts';

/** Outline (x, z) of a rectangle with rounded corners, `r` on the corners listed in `round` (0..3 = −x−z, +x−z, +x+z, −x+z). */
export function planRect(x0: number, x1: number, z0: number, z1: number, r: number, round: number[] = [0, 1, 2, 3], steps = 6): Pt[] {
  const corners: [number, number, number][] = [
    [x0 + r, z0 + r, Math.PI],
    [x1 - r, z0 + r, -Math.PI / 2],
    [x1 - r, z1 - r, 0],
    [x0 + r, z1 - r, Math.PI / 2],
  ];
  const sharp: Pt[] = [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ];
  const pts: Pt[] = [];
  corners.forEach(([cx, cz, a0], i) => {
    if (!round.includes(i)) {
      pts.push(sharp[i]!);
      return;
    }
    for (let k = 0; k <= steps; k++) {
      const a = a0 + ((Math.PI / 2) * k) / steps;
      pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
  });
  return pts;
}

/**
 * Upright prism over `plan` (a convex outline) from y0 to y1, flat shaded,
 * every face turned away from the middle.
 */
export function plinth(plan: Pt[], y0: number, y1: number): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const cx = plan.reduce((a, p) => a + p[0], 0) / plan.length;
  const cz = plan.reduce((a, p) => a + p[1], 0) / plan.length;
  const quad = (a: number[], b: number[], c: number[], d: number[], nx: number, ny: number, nz: number) => {
    const i = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    // Wind so that the face normal agrees with (nx, ny, nz).
    const e1 = [b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!];
    const e2 = [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!];
    const n = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    if (n[0]! * nx + n[1]! * ny + n[2]! * nz >= 0) index.push(i, i + 1, i + 2, i, i + 2, i + 3);
    else index.push(i, i + 2, i + 1, i, i + 3, i + 2);
  };
  plan.forEach(([x, z], i) => {
    const [x2, z2] = plan[(i + 1) % plan.length]!;
    quad([x, y0, z], [x2, y0, z2], [x2, y1, z2], [x, y1, z], (x + x2) / 2 - cx, 0, (z + z2) / 2 - cz);
  });
  // Caps as fans from the centre.
  for (const [y, ny] of [
    [y1, 1],
    [y0, -1],
  ] as const) {
    plan.forEach(([x, z], i) => {
      const [x2, z2] = plan[(i + 1) % plan.length]!;
      const c = [cx, y, cz];
      quad(c, [x, y, z], [x2, y, z2], c, 0, ny, 0);
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
