/**
 * Equipment boxes under the floor and the couplers at the car ends.
 * PLACEHOLDER(e235-underfloor): which box hangs where on which car type is
 * not known yet; the boxes only give the typical look between the bogies.
 */
import { BODY_BOTTOM_M } from '../../src/sim/e235Body.ts';
import { COUPLER_HEIGHT_M } from '../../src/sim/e235Front.ts';
import { UNDERFLOOR_BOTTOM_M } from '../../src/sim/e235Equipment.ts';
import type { Parts } from './parts.ts';
import { boxFromTo } from './shapes.ts';

/** Box between z0 and z1, from x0 to x1, hanging from the underframe. */
export interface UnderfloorBox {
  z0: number;
  z1: number;
  x0: number;
  x1: number;
  /** Lower edge (default UNDERFLOOR_BOTTOM_M). */
  bottom?: number;
}

/** Boxes of a car with traction equipment (placeholder layout). */
export const MOTOR_CAR_BOXES: UnderfloorBox[] = [
  { z0: -4.9, z1: -2.3, x0: -1.25, x1: 1.25 },
  { z0: -2.0, z1: -0.3, x0: -1.25, x1: 0.2, bottom: 0.55 },
  { z0: 0.1, z1: 2.2, x0: -0.4, x1: 1.25 },
  { z0: 2.6, z1: 4.9, x0: -1.25, x1: 1.25, bottom: 0.6 },
];

/** Boxes of a trailer or cab car (placeholder layout). */
export const TRAILER_BOXES: UnderfloorBox[] = [
  { z0: -4.6, z1: -2.6, x0: -1.25, x1: 0.9, bottom: 0.6 },
  { z0: -1.2, z1: 1.4, x0: -1.25, x1: 1.25 },
  { z0: 2.8, z1: 4.5, x0: 0.1, x1: 1.25, bottom: 0.65 },
];

export function addUnderfloor(parts: Parts, boxes: UnderfloorBox[], zShift = 0): void {
  for (const b of boxes) {
    const bottom = b.bottom ?? UNDERFLOOR_BOTTOM_M;
    parts.add('underfloor', boxFromTo(b.x0, bottom, b.z0 + zShift, b.x1, BODY_BOTTOM_M, b.z1 + zShift), 'underfloor');
  }
}

/** Coupler between the body end at zEnd and the coupling plane at zPlane. */
export function addCoupler(parts: Parts, zEnd: number, zPlane: number): void {
  const y = COUPLER_HEIGHT_M;
  const zBack = zEnd - Math.sign(zPlane - zEnd) * 0.6;
  parts.add('bogie', boxFromTo(-0.08, y - 0.08, Math.min(zBack, zPlane), 0.08, y + 0.08, Math.max(zBack, zPlane)), 'bogie');
  const zHead = zPlane - Math.sign(zPlane - zEnd) * 0.12;
  parts.add('bogie', boxFromTo(-0.16, y - 0.13, Math.min(zHead, zPlane), 0.16, y + 0.13, Math.max(zHead, zPlane)), 'bogie');
}
