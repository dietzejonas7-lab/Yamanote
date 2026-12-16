/** Upright prisms from plan outlines (x, z): bumper blocks, skirt and roof boxes of the E259. */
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
 * Prism through plan outlines (x, z) at rising heights, flat shaded, every
 * face turned away from the middle; all plans have the same point count.
 * Lets a front lean (bumper faces, skirt).
 */
export function stack(levels: { y: number; plan: Pt[] }[]): BufferGeometry {
  const pos: number[] = [];
  const index: number[] = [];
  const all = levels.flatMap((l) => l.plan);
  const cx = all.reduce((a, p) => a + p[0], 0) / all.length;
  const cz = all.reduce((a, p) => a + p[1], 0) / all.length;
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
  for (let k = 0; k + 1 < levels.length; k++) {
    const { y: y0, plan: p0 } = levels[k]!;
    const { y: y1, plan: p1 } = levels[k + 1]!;
    p0.forEach(([x, z], i) => {
      const j = (i + 1) % p0.length;
      const [x2, z2] = p0[j]!;
      const [x3, z3] = p1[j]!;
      const [x4, z4] = p1[i]!;
      quad([x, y0, z], [x2, y0, z2], [x3, y1, z3], [x4, y1, z4], (x + x2 + x3 + x4) / 4 - cx, 0, (z + z2 + z3 + z4) / 4 - cz);
    });
  }
  // Caps as fans from the centre.
  for (const [{ y, plan }, ny] of [
    [levels.at(-1)!, 1],
    [levels[0]!, -1],
  ] as const) {
    const px = plan.reduce((a, p) => a + p[0], 0) / plan.length;
    const pz = plan.reduce((a, p) => a + p[1], 0) / plan.length;
    plan.forEach(([x, z], i) => {
      const [x2, z2] = plan[(i + 1) % plan.length]!;
      // Triangle from the centre, wound to face ±y.
      const k = pos.length / 3;
      pos.push(px, y, pz, x, y, z, x2, y, z2);
      const up = (x - px) * (z2 - pz) - (z - pz) * (x2 - px) < 0;
      index.push(...(up === ny > 0 ? [k, k + 1, k + 2] : [k, k + 2, k + 1]));
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Upright prism over `plan` (a convex outline) from y0 to y1. */
export function plinth(plan: Pt[], y0: number, y1: number): BufferGeometry {
  return stack([
    { y: y0, plan },
    { y: y1, plan },
  ]);
}
