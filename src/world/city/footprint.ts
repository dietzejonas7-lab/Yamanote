/**
 * Footprints of the city's buildings in world x/z: the rectangle along our
 * line (optionally inset or with cut corners), with the face each edge
 * belongs to. Engine-free.
 */
import type { BuildingSpec } from './buildingSpec.ts';
import type { Face } from './facade.ts';

export type XZ = readonly [number, number];

export interface Footprint {
  points: XZ[];
  faces: Face[];
}

/** A point at `along` and `across` (to the left) from the building's centre. */
export function local(b: BuildingSpec, along: number, across: number): [number, number] {
  return [b.x + b.ax * along + b.az * across, b.z + b.az * along - b.ax * across];
}

/**
 * The footprint rectangle inset by `inset`, its corners cut off by `chamfer`;
 * `ha`/`hn` override the half sizes and `ca`/`cn` move its centre.
 */
export function footprint(b: BuildingSpec, inset = 0, chamfer = 0, ha = b.halfAlong, hn = b.halfAcross, ca = 0, cn = 0): Footprint {
  const a = ha - inset;
  const n = hn - inset;
  // The edge at −n (to the right) is the front when the front looks right.
  const right: Face = b.front === -1 ? 'front' : 'back';
  const left: Face = b.front === 1 ? 'front' : 'back';
  const corners: [number, number, Face][] = [
    [-a, -n, right],
    [a, -n, 'side'],
    [a, n, left],
    [-a, n, 'side'],
  ];
  const c = Math.min(chamfer, a * 0.4, n * 0.4);
  const points: XZ[] = [];
  const faces: Face[] = [];
  corners.forEach(([u, v, face], i) => {
    const [nu, nv] = corners[(i + 1) % 4]!;
    if (c > 0) {
      // Each corner becomes two points; the short edge between them counts as a side.
      const [pu, pv] = corners[(i + 3) % 4]!;
      points.push(local(b, ca + u + Math.sign(pu - u) * c, cn + v + Math.sign(pv - v) * c));
      faces.push('side');
      points.push(local(b, ca + u + Math.sign(nu - u) * c, cn + v + Math.sign(nv - v) * c));
      faces.push(face);
    } else {
      points.push(local(b, ca + u, cn + v));
      faces.push(face);
    }
  });
  return { points, faces };
}
