/**
 * Raised driver's platform and the driver's seat after the TF3 mod: light
 * step with a vent grille, blue seat with a tall backrest on a column with a
 * four-armed base, one grey armrest on the right.
 */
import type { BufferGeometry } from 'three';
import {
  CAB_FLOOR_M as F,
  DRIVER_PLATFORM_M as P,
  PLATFORM_D_M,
  PLATFORM_X_M,
  SEAT_AT_M,
  SEAT_BACK_M,
  SEAT_HEIGHT_M as SH,
  SEAT_SIZE_M,
} from '../../src/sim/e235Cab.ts';
import type { CabFrame } from './cabRoom.ts';
import { planeX, planeZ, rect } from './cabShapes.ts';
import type { Parts } from './parts.ts';
import { beam, boxFromTo, cylinderY } from './shapes.ts';

export function addCabSeat(parts: Parts, f: CabFrame): void {
  const [px0, px1] = PLATFORM_X_M;
  const pz0 = f.zFront - PLATFORM_D_M[1];
  const pz1 = f.zFront - PLATFORM_D_M[0];
  parts.add('interior', boxFromTo(px0, F, pz0, px1, P, pz1), 'cabWalls');
  // Vent grille low on the back and the right side of the step.
  const grille: BufferGeometry[] = [];
  for (let k = 0; k < 3; k++) {
    const y = F + 0.05 + k * 0.04;
    grille.push(planeZ(pz0 - 0.003, -1, rect(px0 + 0.1, y, px1 - 0.2, y + 0.018)));
    grille.push(planeX(px0 - 0.003, -1, rect(pz0 + 0.08, y, pz1 - 0.08, y + 0.018)));
  }
  parts.add('black', grille, 'cabBlack');

  const [sx, sd] = SEAT_AT_M;
  const sz = f.zFront - sd;
  const [w, depth] = SEAT_SIZE_M;
  const legs: BufferGeometry[] = [cylinderY(0.04, P, SH - 0.1, sx, sz)];
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (Math.PI * k) / 2;
    legs.push(beam([sx, P + 0.025, sz], [sx + 0.26 * Math.sin(a), P + 0.015, sz + 0.26 * Math.cos(a)], 0.05, 0.03));
  }
  parts.add('interiorDark', legs, 'cabDark');
  const cushion = boxFromTo(sx - w / 2, SH - 0.1, sz - depth / 2, sx + w / 2, SH, sz + depth / 2);
  // Tall backrest leaning back 10° from the rear edge of the cushion.
  const back = boxFromTo(-w / 2, 0, -0.1, w / 2, SEAT_BACK_M, 0).rotateX((-10 * Math.PI) / 180);
  back.translate(sx, SH - 0.08, sz - depth / 2 + 0.03);
  parts.add('seat', [cushion, back], 'cabSeat');
  // Armrest on the right (−x) side, on a post from the backrest.
  const ax = sx - w / 2 - 0.035;
  const arm = [
    boxFromTo(ax - 0.03, SH + 0.17, sz - 0.2, ax + 0.03, SH + 0.22, sz + 0.12),
    boxFromTo(ax - 0.015, SH - 0.05, sz - 0.2, ax + 0.015, SH + 0.17, sz - 0.17),
  ];
  parts.add('equipment', arm, 'cabEquipment');
}
