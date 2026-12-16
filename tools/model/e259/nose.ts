/**
 * Front end of the E259 cab cars (2023 colours): the raised canopy
 * (canopy.ts), the face (face.ts) and under it white bumper pods either
 * side of the coupler recess over a full-width skirt, a black stripe above
 * a white lip; their fronts lean back. Shapes after the mod screenshots,
 * heights after photos of Ne003/Ne007/Ne010 (Wikimedia Commons).
 * PLACEHOLDER(e259-front): proportions measured on the photos (≈).
 */
import { E259_CANOPY_FROM_TIP_M } from '../../../src/sim/e259.ts';
import { COUPLER_HEIGHT_M } from '../../../src/sim/e235Front.ts';
import type { MaterialName } from '../materials.ts';
import type { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { boxFromTo } from '../shapes.ts';
import { addCoupler } from '../underfloor.ts';
import { addCanopy, canopyRing } from './canopy.ts';
import { addFace, faceEdges, faceZ, halfWidth, onFace } from './face.ts';
import { at, type FaceZ, rows } from './facePatch.ts';
import { addFrontLettering } from './lettering.ts';
import { planRect, stack } from './plinth.ts';
import type { BandRing } from './section.ts';

/** Coupler recess under the centre panel. */
const RECESS = { half: 0.56, bottom: 0.62, top: 1.06, depth: 0.55 };
/**
 * Lower front, bottom to top: white lip, black stripe, white pods. `reach`
 * = how far the layer's front stands ahead of the face foot at its bottom
 * and at its top (the fronts lean back), `back` how far its sides run back
 * behind it; `inner` = pods start this far out.
 */
const LOWER: { material: MaterialName; y0: number; y1: number; reach: [number, number]; back: [number, number]; inner: number }[] = [
  { material: 'nexWhite', y0: 0.3, y1: 0.4, reach: [0.36, 0.33], back: [0.45, 0.6], inner: 0 },
  { material: 'black', y0: 0.4, y1: 0.62, reach: [0.33, 0.24], back: [0.6, 1.0], inner: 0 },
  { material: 'nexWhite', y0: 0.62, y1: 0.98, reach: [0.2, 0.02], back: [1.0, 1.3], inner: RECESS.half + 0.02 },
];

/**
 * Layer from y[0] to y[1] between x0 and x1: its front leans from front[0]
 * (bottom) to front[1] (top), its rear edge along the side rises backwards
 * from back[0] to back[1], so the skirt reads as a wedge from the side.
 */
function layer(x0: number, x1: number, back: [number, number], front: [number, number], y: [number, number], round: number[]) {
  const plan = (z0: number, z1: number): Pt[] => planRect(x0, x1, z0, z1, 0.5, round);
  return stack([
    { y: y[0], plan: plan(back[0], front[0]) },
    { y: y[1], plan: plan(back[1], front[1]) },
  ]);
}

function addLowerFront(parts: Parts, w: number, zOf: FaceZ, zCoupler: number): void {
  const zFoot = zOf(0, 1.0);
  const xs = w - 0.09;
  for (const l of LOWER) {
    const front: [number, number] = [zFoot + l.reach[0], zFoot + l.reach[1]];
    const back: [number, number] = [zFoot - l.back[0], zFoot - l.back[1]];
    if (l.inner === 0) {
      parts.add(l.material, layer(-xs, xs, back, front, [l.y0, l.y1], [2, 3]));
    } else {
      parts.add(l.material, layer(l.inner, xs, back, front, [l.y0, l.y1], [2]));
      parts.add(l.material, layer(-xs, -l.inner, back, front, [l.y0, l.y1], [3]));
    }
  }
  // Coupler recess: dark box behind the opening, the opening on the face under the panel.
  const r = RECESS;
  parts.add('black', boxFromTo(-r.half, r.bottom, zFoot - r.depth, r.half, r.top, zFoot - 0.02));
  onFace(parts, 'black', rows(0.95, 1.07, 0.06), at(-r.half), at(r.half), 8, zOf, 1);
  addCoupler(parts, zFoot - 0.6, zCoupler);
  // Electric coupler under the coupler head.
  const yE = COUPLER_HEIGHT_M - 0.18;
  parts.add('stainless', boxFromTo(-0.2, yE - 0.07, zCoupler - 0.22, 0.2, yE + 0.07, zCoupler - 0.05));
}

/**
 * Cab from where the canopy starts rising to the nose tip at zTip (cab end
 * at +z), front coupler to zCoupler, `set` the set number on the face.
 * The roof behind is the caller's; returns z where it ends.
 */
export function addNose(parts: Parts, ring: BandRing, zTip: number, zCoupler: number, set: string): number {
  const w = ring.section.halfWidth;
  const zOf = faceZ(zTip, w);
  const last = canopyRing(ring.pts.slice(1, ring.crown + 1), 0, zTip, zOf);
  const hw = halfWidth(last);
  const ys = last.map(([, y]) => y);
  const edges = faceEdges(hw, Math.max(...ys));
  addCanopy(parts, ring, zTip, zOf, edges);
  addFace(parts, hw, ys, edges, zOf);
  addFrontLettering(parts, zOf, set);
  addLowerFront(parts, w, zOf, zCoupler);
  return zTip - E259_CANOPY_FROM_TIP_M;
}
