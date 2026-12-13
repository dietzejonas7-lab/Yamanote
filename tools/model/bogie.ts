/**
 * Bolsterless bogie as a simple solid: wheelsets, side frames, transom,
 * axle boxes, air springs. Proportions are placeholders apart from the
 * wheel diameter and wheelbase in src/sim/e235Equipment.ts.
 */
import { WHEELBASE_M, WHEEL_DIAMETER_M, WHEEL_WIDTH_M } from '../../src/sim/e235Equipment.ts';
import { RAIL_CENTRE_OFFSET_M } from '../../src/world/trackConstants.ts';
import { prism } from './loft.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo, cylinderX, cylinderY } from './shapes.ts';

// PLACEHOLDER(e235-bogie): frame proportions (modelling choice, not measured).
const FRAME_X_M = 1.02;
const FRAME_WIDTH_M = 0.16;
const AIR_SPRING_RADIUS_M = 0.26;

/** Side frame in (z, y): high over the axle boxes, low in the middle. */
function sideFrame(): Pt[] {
  const h = WHEELBASE_M / 2;
  return [
    [-h - 0.45, 0.62],
    [-h + 0.25, 0.56],
    [-0.45, 0.5],
    [0.45, 0.5],
    [h - 0.25, 0.56],
    [h + 0.45, 0.62],
    [h + 0.45, 0.74],
    [h - 0.2, 0.74],
    [0.5, 0.82],
    [-0.5, 0.82],
    [-h + 0.2, 0.74],
    [-h - 0.45, 0.74],
  ];
}

export function addBogie(parts: Parts, zc: number): void {
  const r = WHEEL_DIAMETER_M / 2;
  for (const dz of [-WHEELBASE_M / 2, WHEELBASE_M / 2]) {
    const z = zc + dz;
    for (const side of [-1, 1]) {
      parts.add('wheel', cylinderX(r, WHEEL_WIDTH_M, side * RAIL_CENTRE_OFFSET_M, r, z, 20), 'wheel');
      parts.add('bogie', boxFromTo(side * (FRAME_X_M - 0.12), r - 0.13, z - 0.16, side * (FRAME_X_M + 0.12), r + 0.17, z + 0.16), 'bogie');
    }
    parts.add('bogie', cylinderX(0.085, 2 * FRAME_X_M, 0, r, z, 10), 'bogie');
  }
  const frame = sideFrame();
  for (const side of [-1, 1]) {
    // prism() extrudes along z; turn the (z, y) outline so it extrudes along x.
    for (const g of prism(frame, -FRAME_WIDTH_M / 2, FRAME_WIDTH_M / 2)) {
      g.rotateY(-Math.PI / 2);
      g.translate(side * FRAME_X_M, 0, zc);
      parts.add('bogie', g, 'bogie');
    }
    parts.add('rubber', cylinderY(AIR_SPRING_RADIUS_M, 0.82, 1.0, side * FRAME_X_M, zc, 16), 'rubber');
  }
  parts.add('bogie', boxFromTo(-FRAME_X_M, 0.54, zc - 0.2, FRAME_X_M, 0.76, zc + 0.2), 'bogie');
}
