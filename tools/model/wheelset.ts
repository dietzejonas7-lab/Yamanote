/**
 * Wheelset parts: turned wheels (tread, flange on the inner side, dished
 * web, hub), axle, and the axle boxes with their springs and the axle beam
 * reaching towards the bogie centre. PLACEHOLDER(e235-bogie): proportions
 * apart from the wheel diameter are modelling choices.
 */
import { LatheGeometry, Vector2 } from 'three';
import { WHEEL_DIAMETER_M, WHEEL_WIDTH_M } from '../../src/sim/e235Equipment.ts';
import { RAIL_CENTRE_OFFSET_M } from '../../src/world/trackConstants.ts';
import type { Parts } from './parts.ts';
import { beam, cylinderX, cylinderY } from './shapes.ts';

const R = WHEEL_DIAMETER_M / 2;
const W = WHEEL_WIDTH_M / 2;
const FLANGE_M = 0.028;
const SEGMENTS = 16;
/** Lateral centre of the axle boxes. */
export const AXLE_BOX_X_M = 1.02;

/**
 * Wheel profile as (radius, offset along the axle), from the axis on the
 * outer side round to the axis on the inner side; +offset = towards the
 * track centre.
 */
function profile(): Vector2[] {
  const p: [number, number][] = [
    [0.001, -0.075],
    [0.1, -0.075],
    [0.12, -0.035],
    [0.31, -0.03],
    [R - 0.05, -W],
    [R, -W],
    [R, W - 0.025],
    [R + FLANGE_M, W - 0.01],
    [R + FLANGE_M, W],
    [R - 0.05, W],
    [0.31, 0.03],
    [0.1, 0.075],
    [0.001, 0.075],
  ];
  // LatheGeometry turns about y with x as radius; y becomes the axle offset.
  return p.map(([r, a]) => new Vector2(r, a));
}

/** Wheel on the rail at side ±1, axle at height R, position z. */
function wheel(parts: Parts, side: 1 | -1, z: number): void {
  const g = new LatheGeometry(profile(), SEGMENTS);
  // Axle along y → along x; +y (inner side) must point to the track centre.
  g.rotateZ(side > 0 ? Math.PI / 2 : -Math.PI / 2);
  g.translate(side * RAIL_CENTRE_OFFSET_M, R, z);
  parts.add('wheel', g, 'wheel');
}

/** Axle box at side ±1 and its spring; the axle beam points to zc. */
function axleBox(parts: Parts, side: 1 | -1, z: number, zc: number): void {
  const x = side * AXLE_BOX_X_M;
  parts.add('bogie', cylinderX(0.12, 0.2, x, R, z, 12), 'bogie');
  parts.add('bogie', cylinderX(0.09, 0.03, x + side * 0.11, R, z, 12), 'bogie');
  // Coil spring seat and spring on top of the box.
  parts.add('bogie', cylinderY(0.1, R + 0.1, R + 0.13, x, z, 10), 'bogie');
  parts.add('rubber', cylinderY(0.085, R + 0.13, R + 0.25, x, z, 10), 'rubber');
  // Axle beam from the box towards the bogie centre, ending in a rubber bush.
  const d = Math.sign(zc - z);
  parts.add('bogie', beam([x, R - 0.04, z], [x, R - 0.02, z + d * 0.48], 0.1, 0.09), 'bogie');
  parts.add('rubber', cylinderX(0.06, 0.14, x, R - 0.02, z + d * 0.5, 10), 'rubber');
}

/** Wheelset at z with axle boxes; zc = bogie centre. */
export function addWheelset(parts: Parts, z: number, zc: number): void {
  for (const side of [-1, 1] as const) {
    wheel(parts, side, z);
    axleBox(parts, side, z, zc);
  }
  parts.add('bogie', cylinderX(0.085, 2 * AXLE_BOX_X_M - 0.2, 0, R, z, 12), 'bogie');
}
