/**
 * Front end of the E259 cab cars (2023 colours): the raised canopy
 * (canopy.ts), the face (face.ts) with the coupler notch at the bottom of
 * its panel, the skirt (skirt.ts) and the coupler between the pods. Shapes
 * after the mod screenshots, heights after photos of Ne003/Ne007/Ne010
 * (Wikimedia Commons).
 * PLACEHOLDER(e259-front): proportions measured on the photos (≈).
 */
import { E259_CANOPY_FROM_TIP_M } from '../../../src/sim/e259.ts';
import { COUPLER_HEIGHT_M } from '../../../src/sim/e235Front.ts';
import type { Parts } from '../parts.ts';
import { boxFromTo } from '../shapes.ts';
import { addCanopy, canopyRing } from './canopy.ts';
import { addFace, FACE_BACK_M, faceEdges, faceZ, halfWidth, NOTCH } from './face.ts';
import type { FaceZ } from './facePatch.ts';
import { addFrontLettering } from './lettering.ts';
import { addSkirt, SKIRT } from './skirt.ts';
import type { BandRing } from './section.ts';

/** Dark box with an open front: x0..x1, y0..y1, from zBack to zFront. */
function pocket(parts: Parts, x0: number, x1: number, y0: number, y1: number, zBack: number, zFront: number): void {
  const t = 0.02;
  parts.add('black', boxFromTo(x0, y0, zBack, x1, y1, zBack + t));
  parts.add('black', boxFromTo(x0, y1 - t, zBack, x1, y1, zFront));
  parts.add('black', boxFromTo(x0, y0, zBack, x0 + t, y1, zFront));
  parts.add('black', boxFromTo(x1 - t, y0, zBack, x1, y1, zFront));
}

/**
 * Coupler as on the mod screenshots and photos: a tall head on its shank
 * and under it the electric coupler, a dark box stepped like a stair.
 * PLACEHOLDER(e259-coupler): sizes measured on the photos (≈).
 */
function addFrontCoupler(parts: Parts, zFoot: number, zCoupler: number): void {
  const y = COUPLER_HEIGHT_M;
  parts.add('nexCoupler', boxFromTo(-0.07, y - 0.07, zFoot - 0.7, 0.07, y + 0.07, zCoupler - 0.15));
  parts.add('nexCoupler', boxFromTo(-0.17, y - 0.16, zCoupler - 0.22, 0.17, y + 0.15, zCoupler - 0.02));
  parts.add('black', boxFromTo(-0.075, y - 0.06, zCoupler - 0.03, 0.075, y + 0.06, zCoupler));
  parts.add('nexCoupler', boxFromTo(0.06, y - 0.12, zCoupler - 0.04, 0.16, y + 0.11, zCoupler));
  parts.add('nexCoupler', boxFromTo(-0.05, y - 0.24, zCoupler - 0.2, 0.05, y - 0.15, zCoupler - 0.1));
  const yE = y - 0.42;
  parts.add('nexCoupler', boxFromTo(-0.21, yE - 0.03, zCoupler - 0.5, 0.21, yE + 0.21, zCoupler - 0.12));
  for (let k = 0; k < 3; k++) {
    const y0 = yE + 0.07 * k;
    parts.add('wheel', boxFromTo(-0.2, y0, zCoupler - 0.2, 0.2, y0 + 0.045, zCoupler - 0.05 - 0.035 * k));
  }
}

function addLowerFront(parts: Parts, w: number, zOf: FaceZ, zTip: number, zCoupler: number): void {
  const zFoot = zOf(0, 1.0);
  addSkirt(parts, zTip - FACE_BACK_M, w);
  // Notch in the bottom of the panel over the coupler, and the dark space between the pods behind it.
  const n = NOTCH;
  pocket(parts, -n.half, n.half, SKIRT.body - 0.01, n.top, zFoot - n.depth, zFoot - 0.005);
  parts.add('black', boxFromTo(-SKIRT.podInner - 0.05, SKIRT.band, zFoot - 0.75, SKIRT.podInner + 0.05, SKIRT.body, zFoot - 0.72));
  addFrontCoupler(parts, zFoot, zCoupler);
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
  addLowerFront(parts, w, zOf, zTip, zCoupler);
  return zTip - E259_CANOPY_FROM_TIP_M;
}
