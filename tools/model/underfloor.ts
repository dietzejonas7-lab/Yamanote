/**
 * Equipment under the floor and the couplers at the car ends.
 * PLACEHOLDER(e235-underfloor): which box hangs where on which car type is
 * not known yet; the boxes only give the typical look between the bogies
 * (photos C2, C4: covers divided into panels with handles; an air
 * reservoir, as in the TF3 mod).
 */
import { LatheGeometry, Vector2 } from 'three';
import { BODY_BOTTOM_M } from '../../src/sim/e235Body.ts';
import { COUPLER_HEIGHT_M } from '../../src/sim/e235Front.ts';
import * as E from '../../src/sim/e235Equipment.ts';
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

/** Air reservoir lying along the car: centre x and z. */
export interface AirTank {
  x: number;
  z: number;
}

/** Boxes of a car with traction equipment (placeholder layout). */
export const MOTOR_CAR_BOXES: UnderfloorBox[] = [
  { z0: -4.9, z1: -2.3, x0: -1.25, x1: 1.25 },
  { z0: -2.0, z1: -0.3, x0: -1.25, x1: 0.2, bottom: 0.55 },
  { z0: 0.1, z1: 2.2, x0: -0.4, x1: 1.25 },
  { z0: 2.6, z1: 4.9, x0: -1.25, x1: 1.25, bottom: 0.6 },
];
export const MOTOR_CAR_TANK: AirTank = { x: 0.8, z: -1.15 };

/** Boxes of a trailer or cab car (placeholder layout). */
export const TRAILER_BOXES: UnderfloorBox[] = [
  { z0: -4.6, z1: -2.6, x0: -1.25, x1: 0.9, bottom: 0.6 },
  { z0: -1.2, z1: 1.4, x0: -1.25, x1: 1.25 },
  { z0: 2.8, z1: 4.5, x0: 0.1, x1: 1.25, bottom: 0.65 },
];
export const TRAILER_TANK: AirTank = { x: -0.75, z: 3.65 };

/** Seams, handles and a bottom lip on a box side facing `side` (±1) at x. */
function cover(parts: Parts, x: number, side: 1 | -1, z0: number, z1: number, bottom: number): void {
  const t = 0.006;
  const top = BODY_BOTTOM_M;
  const n = Math.max(1, Math.round((z1 - z0) / E.UNDERFLOOR_PANEL_M));
  const len = (z1 - z0) / n;
  const proud = (a: number, b: number) => [Math.min(x + side * a, x + side * b), Math.max(x + side * a, x + side * b)] as const;
  const [s0, s1] = proud(-t, t);
  for (let k = 1; k < n; k++) {
    const z = z0 + k * len;
    parts.add('black', boxFromTo(s0, bottom + 0.04, z - 0.008, s1, top - 0.04, z + 0.008), 'black');
  }
  parts.add('black', boxFromTo(s0, top - 0.09, z0 + 0.03, s1, top - 0.075, z1 - 0.03), 'black');
  const [h0, h1] = proud(0, 0.03);
  for (let k = 0; k < n; k++) {
    const z = z0 + (k + 0.5) * len;
    const y = (bottom + top) / 2;
    parts.add('wheel', boxFromTo(h0, y - 0.015, z - 0.07, h1, y + 0.015, z + 0.07), 'underGear');
  }
  const [l0, l1] = proud(-0.02, 0.012);
  parts.add('underfloor', boxFromTo(l0, bottom, z0, l1, bottom + 0.035, z1), 'underfloor');
}

/** Air reservoir with rounded ends and two straps up to the underframe. */
function airTank(parts: Parts, t: AirTank, zShift: number): void {
  const r = E.AIR_TANK_RADIUS_M;
  const h = E.AIR_TANK_LENGTH_M / 2;
  const y = BODY_BOTTOM_M - 0.1 - r;
  const z = t.z + zShift;
  const pts: Vector2[] = [];
  for (let i = 0; i <= 4; i++) pts.push(new Vector2(0.001 + r * Math.sin((i / 4) * (Math.PI / 2)), -h + r * 0.5 * (1 - Math.cos((i / 4) * (Math.PI / 2))) - r * 0.5));
  const ends = pts.slice().reverse().map((p) => new Vector2(p.x, -p.y));
  const g = new LatheGeometry([...pts, ...ends], 14);
  g.rotateX(Math.PI / 2);
  g.translate(t.x, y, z);
  parts.add('bogie', g, 'bogie');
  for (const dz of [-h * 0.55, h * 0.55]) {
    parts.add('underfloor', boxFromTo(t.x - r - 0.01, y - 0.02, z + dz - 0.03, t.x + r + 0.01, BODY_BOTTOM_M, z + dz + 0.03), 'underfloor');
  }
}

export function addUnderfloor(parts: Parts, boxes: UnderfloorBox[], tank: AirTank, zShift = 0): void {
  for (const b of boxes) {
    const bottom = b.bottom ?? E.UNDERFLOOR_BOTTOM_M;
    const [z0, z1] = [b.z0 + zShift, b.z1 + zShift];
    parts.add('underfloor', boxFromTo(b.x0, bottom, z0, b.x1, BODY_BOTTOM_M, z1), 'underfloor');
    if (b.x0 < -1) cover(parts, b.x0, -1, z0, z1, bottom);
    if (b.x1 > 1) cover(parts, b.x1, 1, z0, z1, bottom);
  }
  airTank(parts, tank, zShift);
}

/** Step under the crew door on both sides, between z0 and z1, at the body side x = ±halfWidth. */
export function addCrewSteps(parts: Parts, halfWidth: number, z0: number, z1: number): void {
  const zc = (z0 + z1) / 2;
  const w = 0.22;
  const pitch = (BODY_BOTTOM_M - E.CREW_STEP_BOTTOM_M) / E.CREW_STEP_RUNGS;
  for (const side of [-1, 1]) {
    const x = side * (halfWidth - 0.12);
    for (const dz of [-w, w]) {
      parts.add('bogie', boxFromTo(x - 0.015, E.CREW_STEP_BOTTOM_M - 0.02, zc + dz - 0.015, x + 0.015, BODY_BOTTOM_M, zc + dz + 0.015), 'bogie');
    }
    for (let i = 0; i < E.CREW_STEP_RUNGS; i++) {
      const y = E.CREW_STEP_BOTTOM_M + i * pitch;
      parts.add('bogie', boxFromTo(x - 0.07, y - 0.012, zc - w, x + 0.07, y + 0.012, zc + w), 'bogie');
    }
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
