/**
 * Bolsterless bogie: wheelsets with axle boxes (wheelset.ts), side frames,
 * transom, air springs, and on motor bogies two traction motors with gear
 * cases. Proportions are placeholders apart from the wheel diameter and
 * wheelbase in src/sim/e235Equipment.ts.
 */
import { LatheGeometry, Vector2 } from 'three';
import { WHEELBASE_M, WHEEL_DIAMETER_M } from '../../src/sim/e235Equipment.ts';
import { RAIL_CENTRE_OFFSET_M } from '../../src/world/trackConstants.ts';
import { prism } from './loft.ts';
import type { Parts } from './parts.ts';
import type { Pt } from './profile.ts';
import { boxFromTo, cylinderX, cylinderY } from './shapes.ts';
import { AXLE_BOX_X_M, addWheelset } from './wheelset.ts';

// PLACEHOLDER(e235-bogie): frame proportions, air spring and motor sizes
// (modelling choice, not measured).
const FRAME_X_M = AXLE_BOX_X_M;
const FRAME_WIDTH_M = 0.16;
const AIR_SPRING_RADIUS_M = 0.26;
const AIR_SPRING_Y_M: [number, number] = [0.82, 1.0];
const MOTOR_RADIUS_M = 0.21;
const MOTOR_LENGTH_M = 0.62;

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

/** Air spring: a rubber bellows bulging between two plates. */
function airSpring(parts: Parts, x: number, z: number): void {
  const [y0, y1] = AIR_SPRING_Y_M;
  const r = AIR_SPRING_RADIUS_M;
  const pts = [0, 0.25, 0.5, 0.75, 1].map((t) => new Vector2(r * (0.82 + 0.18 * Math.sin(Math.PI * t)), y0 + 0.02 + t * (y1 - y0 - 0.04)));
  const g = new LatheGeometry(pts, 14);
  g.translate(x, 0, z);
  parts.add('rubber', g, 'rubber');
  parts.add('bogie', cylinderY(r * 0.85, y0, y0 + 0.02, x, z, 14), 'bogie');
  parts.add('underfloor', cylinderY(r * 0.9, y1 - 0.02, y1 + 0.02, x, z, 14), 'underfloor');
}

/** Traction motor between transom and axle at z, gear case next to the wheel. */
function motor(parts: Parts, zAxle: number, zc: number): void {
  const d = Math.sign(zc - zAxle);
  const zm = zAxle + d * 0.42;
  const r = WHEEL_DIAMETER_M / 2;
  parts.add('bogie', cylinderX(MOTOR_RADIUS_M, MOTOR_LENGTH_M, -0.12, r + 0.02, zm, 16), 'bogie');
  const xg = RAIL_CENTRE_OFFSET_M - 0.16;
  parts.add('bogie', boxFromTo(xg - 0.08, r - 0.18, Math.min(zAxle, zm) - 0.12, xg + 0.08, r + 0.2, Math.max(zAxle, zm) + 0.1), 'bogie');
}

/**
 * Far-view stand-in (LOD): side frames and transom as boxes, four plain
 * wheels; a few hundred triangles instead of a few thousand.
 */
export function addSimpleBogie(parts: Parts, zc: number): void {
  const r = WHEEL_DIAMETER_M / 2;
  const h = WHEELBASE_M / 2;
  for (const side of [-1, 1]) {
    const x = side * FRAME_X_M;
    parts.add('bogie', boxFromTo(x - FRAME_WIDTH_M / 2, 0.48, zc - h - 0.4, x + FRAME_WIDTH_M / 2, 0.66, zc + h + 0.4), 'bogie');
    for (const dz of [-h, h]) parts.add('wheel', cylinderX(r, 0.125, side * RAIL_CENTRE_OFFSET_M, r, zc + dz, 10), 'wheel');
  }
  parts.add('bogie', boxFromTo(-FRAME_X_M, 0.54, zc - 0.2, FRAME_X_M, 0.76, zc + 0.2), 'bogie');
}

export function addBogie(parts: Parts, zc: number, motored = false): void {
  for (const dz of [-WHEELBASE_M / 2, WHEELBASE_M / 2]) {
    addWheelset(parts, zc + dz, zc);
    if (motored) motor(parts, zc + dz, zc);
  }
  const frame = sideFrame();
  for (const side of [-1, 1]) {
    // prism() extrudes along z; turn the (z, y) outline so it extrudes along x.
    for (const g of prism(frame, -FRAME_WIDTH_M / 2, FRAME_WIDTH_M / 2)) {
      g.rotateY(-Math.PI / 2);
      g.translate(side * FRAME_X_M, 0, zc);
      parts.add('bogie', g, 'bogie');
    }
    airSpring(parts, side * FRAME_X_M, zc);
  }
  // Transom with the centre pivot under it.
  parts.add('bogie', boxFromTo(-FRAME_X_M, 0.54, zc - 0.2, FRAME_X_M, 0.76, zc + 0.2), 'bogie');
  parts.add('bogie', boxFromTo(-0.2, 0.46, zc - 0.15, 0.2, 0.54, zc + 0.15), 'bogie');
}
