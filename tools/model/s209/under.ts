/**
 * Under the 209-500: skirt (large type with a point) and the dark end of
 * the underframe under the cab front, the coupler there, the step under
 * the crew door, and the equipment boxes between the bogies.
 * PLACEHOLDER(s209-underfloor): box layout after the mod side views (≈);
 * which box is which unit is not known.
 */
import { SKIRT } from '../../../src/sim/s209Front.ts';
import { S209_BODY_BOTTOM_M } from '../../../src/sim/s209.ts';
import { addFrontCoupler } from '../coupler.ts';
import { cap, loft, roundedRect, type Ring } from '../loft.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { boxFromTo } from '../shapes.ts';
import type { AirTank, UnderfloorBox } from '../underfloor.ts';

/** Where the coupler face stands, ahead of the foot of the front face (mod side view ≈). */
const COUPLER_AHEAD_M = 0.22;

/** Upper and lower edge of the skirt at lateral position x. */
function edges(x: number): [number, number] {
  const ax = Math.abs(x);
  const { top, cutTopHalf: t, cutBottomHalf: b, cutBottom, bottomEnds, bottomMiddle, halfWidth: w } = SKIRT;
  const upper = ax <= b ? cutBottom : ax < t ? cutBottom + ((top - cutBottom) * (ax - b)) / (t - b) : top;
  // Lower edge: a shallow V, its outer end rounded off.
  const v = bottomMiddle + ((bottomEnds - bottomMiddle) * ax) / w;
  const round = ax > w - 0.1 ? 0.1 - Math.sqrt(Math.max(0, 0.01 - (ax - (w - 0.1)) ** 2)) : 0;
  return [upper, v + round];
}

function stations(): number[] {
  const { cutTopHalf: t, cutBottomHalf: b, halfWidth: w } = SKIRT;
  const half = [0, b, b, t, t, (t + w) / 2];
  for (let i = 0; i <= 5; i++) half.push(w - 0.1 + 0.1 * Math.sin((Math.PI / 2) * (i / 5)));
  return [...half.slice(1).reverse().map((x) => -x), ...half];
}

/** (a, y, c) → (x = −c, y, z = a): a loft built along z, turned to run along x. */
function turn<T extends ReturnType<typeof loft>>(g: T): T {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, -p.getZ(i), p.getY(i), p.getX(i));
  g.computeVertexNormals();
  return g;
}

/** The skirt: a white plate lofted across the car, its face sweeping back from the point. */
function skirt(parts: Parts, zTip: number): void {
  const rings: Ring[] = stations().map((x) => {
    const [top, bottom] = edges(x);
    const zf = zTip + SKIRT.ahead - (SKIRT.sweep * Math.abs(x)) / SKIRT.halfWidth;
    const zb = zf - SKIRT.thickness;
    const pts: Pt[] = [
      [zb, bottom],
      [zf, bottom],
      [zf, top],
      [zb, top],
    ];
    return { pts, z: -x };
  });
  rings.reverse();
  parts.add('s209White', turn(loft(rings, true, 30)), 'front');
  const first = rings[0]!;
  const last = rings[rings.length - 1]!;
  parts.add('s209White', [turn(cap(first.pts, first.z as number, -1)), turn(cap(last.pts, last.z as number, 1))], 'front');
  // Stays from the back of the skirt up to the underframe.
  for (const sx of [-1, 1]) {
    const x = sx * 0.85;
    const zb = zTip + SKIRT.ahead - (SKIRT.sweep * 0.85) / SKIRT.halfWidth - SKIRT.thickness;
    parts.add('black', boxFromTo(x - 0.03, SKIRT.top - 0.1, zb - 0.25, x + 0.03, S209_BODY_BOTTOM_M, zb), 'black');
  }
}

/** Under the cab front: skirt, the dark end of the underframe with two boxes, the coupler. */
export function addS209UnderFront(parts: Parts, zTip: number): void {
  skirt(parts, zTip);
  const top = S209_BODY_BOTTOM_M;
  parts.add('black', cap(roundedRect(0, (top + 0.35) / 2, 2.3, top - 0.35, 0), zTip - 0.45, 1), 'black');
  for (const sx of [-1, 1]) {
    const x = sx * 0.85;
    parts.add('rubber', boxFromTo(x - 0.2, 0.62, zTip - 0.45, x + 0.2, top, zTip - 0.2), 'rubber');
  }
  addFrontCoupler(parts, zTip + COUPLER_AHEAD_M);
}

/** Ladder under the crew door (from z0 to z1) on both sides. */
export function addS209CrewSteps(parts: Parts, halfWidth: number, z0: number, z1: number): void {
  const zc = (z0 + z1) / 2;
  const w = 0.2;
  const bottom = 0.5;
  for (const side of [-1, 1]) {
    const x = side * (halfWidth - 0.13);
    for (const dz of [-w, w]) parts.add('s209Step', boxFromTo(x - 0.015, bottom - 0.02, zc + dz - 0.015, x + 0.015, S209_BODY_BOTTOM_M, zc + dz + 0.015), 's209Step');
    for (const y of [bottom, bottom + 0.21]) parts.add('s209Step', boxFromTo(x - 0.06, y - 0.012, zc - w, x + 0.06, y + 0.012, zc + w), 's209Step');
  }
}

/** Equipment between the bogies (car centre at z = 0), per car type. */
export const S209_BOXES: Record<'cab' | 'motor' | 'motor2' | 'trailer', { boxes: UnderfloorBox[]; tank: AirTank }> = {
  cab: {
    boxes: [
      { z0: -4.7, z1: -3.4, x0: -1.2, x1: 1.2, bottom: 0.6 },
      { z0: -3.1, z1: -0.6, x0: -1.25, x1: 1.25 },
      { z0: 2.4, z1: 3.9, x0: -1.25, x1: 1.0, bottom: 0.6 },
    ],
    tank: { x: 0.75, z: 1.0 },
  },
  motor: {
    boxes: [
      { z0: -4.9, z1: -1.7, x0: -1.25, x1: 1.25 },
      { z0: -1.3, z1: 0.5, x0: -0.4, x1: 1.25, bottom: 0.55 },
      { z0: 0.9, z1: 3.2, x0: -1.25, x1: 1.25 },
      { z0: 3.6, z1: 4.9, x0: -1.25, x1: 0.3, bottom: 0.62 },
    ],
    tank: { x: -0.8, z: -0.4 },
  },
  motor2: {
    boxes: [
      { z0: -4.6, z1: -1.9, x0: -1.25, x1: 1.25 },
      { z0: -1.4, z1: 0.3, x0: -1.25, x1: 0.2, bottom: 0.5 },
      { z0: 0.8, z1: 3.7, x0: -1.25, x1: 1.25, bottom: 0.6 },
    ],
    tank: { x: 0.8, z: -0.55 },
  },
  trailer: {
    boxes: [
      { z0: -3.9, z1: -1.7, x0: -1.25, x1: 0.9, bottom: 0.6 },
      { z0: 0.3, z1: 2.6, x0: -1.25, x1: 1.25 },
    ],
    tank: { x: 0.75, z: -0.7 },
  },
};
