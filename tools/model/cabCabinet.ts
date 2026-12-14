/**
 * Cabinets on the assistant's side after the TF3 mod: one light-grey block
 * under the right part of the windscreen, its back face split into doors
 * with louvre groups, a small label panel and a slanting bar; a knob panel on
 * the right wall above it.
 */
import type { BufferGeometry } from 'three';
import { CABINET_BACK_D_M, CABINET_TOP_M as TOP, CABINET_X_M, CAB_FLOOR_M as F, CAB_HALF_WIDTH_M as W } from '../../src/sim/e235Cab.ts';
import type { CabFrame } from './cabRoom.ts';
import { circle, planeX, planeZ, rect } from './cabShapes.ts';
import type { Parts } from './parts.ts';
import { beam, boxFromTo } from './shapes.ts';

// PLACEHOLDER(e235-cab): door split, louvres and panels read off the mod (≈).
const DOOR_EDGES_X_M = [-0.35, -0.87];
/** Louvre groups per door: rows (height of the lowest slot) and column offsets from the door centre. */
const LOUVRE_ROWS_M = [F + 0.2, F + 0.42, F + 0.64];
const LOUVRE_COLUMNS_M = [-0.12, 0.12];

export function addCabCabinet(parts: Parts, f: CabFrame): void {
  const [x0, x1] = CABINET_X_M;
  const zb = f.zFront - CABINET_BACK_D_M;
  parts.add('interior', boxFromTo(x0, F, zb, x1, TOP, f.zFront), 'cabWalls');
  const face = zb - 0.003;
  const dark: BufferGeometry[] = [];
  // Door seams and the seam under the top.
  for (const x of DOOR_EDGES_X_M) dark.push(planeZ(face, -1, rect(x - 0.004, F + 0.04, x + 0.004, TOP - 0.06)));
  dark.push(planeZ(face, -1, rect(x0 + 0.02, TOP - 0.065, x1 - 0.02, TOP - 0.057)));
  // Louvres on the two outer doors.
  const doors: [number, number][] = [
    [DOOR_EDGES_X_M[1]!, DOOR_EDGES_X_M[0]!],
    [x0, DOOR_EDGES_X_M[1]!],
  ];
  for (const [a, b] of doors) {
    const c = (a + b) / 2;
    for (const y0 of LOUVRE_ROWS_M) {
      for (const dx of LOUVRE_COLUMNS_M) {
        for (let k = 0; k < 4; k++) {
          const y = y0 + k * 0.03;
          dark.push(planeZ(face, -1, rect(c + dx - 0.08, y, c + dx + 0.08, y + 0.013)));
        }
      }
    }
  }
  parts.add('black', dark, 'cabBlack');
  // Narrow door next to the desk: small dark panel with a yellow label (mod).
  parts.add('interiorDark', planeZ(face - 0.001, -1, rect(-0.27, 1.7, 0.02, 1.95)), 'cabDark');
  parts.add('yellow', planeZ(face - 0.003, -1, rect(-0.2, 1.86, -0.05, 1.89)), 'cabMats');
  // Slanting light bar across the outer door (mod 34).
  parts.add('equipment', beam([-1.28, F + 0.12, zb - 0.02], [-0.98, TOP - 0.08, zb - 0.02], 0.035, 0.02), 'cabEquipment');
  // Knob panel on the right wall above the back end of the cabinets.
  const zp0 = zb + 0.05;
  const zp1 = zb + 0.42;
  parts.add('interior', boxFromTo(-W, TOP + 0.05, zp0, -W + 0.06, TOP + 0.32, zp1), 'cabWalls');
  parts.add('interiorDark', planeX(-W + 0.063, 1, rect(zp0 + 0.03, TOP + 0.08, zp1 - 0.03, TOP + 0.29)), 'cabDark');
  const knobs = [0, 1, 2].map((k) => {
    const g = planeX(-W + 0.066, 1, circle(zp0 + 0.1 + k * 0.1, TOP + 0.22, 0.02, 12));
    return g;
  });
  parts.add('black', knobs, 'cabBlack');
  parts.add('yellow', planeX(-W + 0.066, 1, rect(zp0 + 0.12, TOP + 0.11, zp0 + 0.26, TOP + 0.14)), 'cabMats');
}
