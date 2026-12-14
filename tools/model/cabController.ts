/**
 * One-handle master controller on the driver's desk (TF3 mod, ≈): black
 * plate with the slot and a lit notch scale, and the handle as its own node
 * `masterHandle`, origin at the pivot, so the game can tilt it about x with
 * the lever (src/train/cab.ts). Sizes in src/sim/e235MasterController.ts.
 */
import { Group } from 'three';
import { DESK_SURFACE_M as SURF } from '../../src/sim/e235Cab.ts';
import {
  MC_GRIP_M,
  MC_PIVOT_D_M,
  MC_PIVOT_Y_M,
  MC_PLATE_D_M,
  MC_PLATE_X_M,
  MC_SCALE_X_M,
  MC_SLOT_D_M,
  MC_SLOT_HALF_WIDTH_M,
  MC_SLOT_X_M,
  MC_STEM_M,
  scaleMarkD,
} from '../../src/sim/e235MasterController.ts';
import { EB_NOTCH, MAX_POWER_NOTCH } from '../../src/sim/train.ts';
import { circle, planeY, rect } from './cabShapes.ts';
import type { CabFrame } from './cabRoom.ts';
import type { MaterialName } from './materials.ts';
import { Parts } from './parts.ts';
import { boxFromTo, cylinderX } from './shapes.ts';

/** Name of the handle node in e235-cab.glb. */
export const MASTER_HANDLE_NODE = 'masterHandle';

/** Plate, slot, notch scale and a lit ring, fixed in the desk. */
export function addMasterControllerPlate(parts: Parts, f: CabFrame): void {
  const z = (d: number) => f.zFront - d;
  const [x0, x1] = MC_PLATE_X_M;
  const [d0, d1] = MC_PLATE_D_M;
  parts.add('black', planeY(SURF + 0.002, 1, rect(x0, z(d0), x1, z(d1))), 'cabBlack');
  // The slot: a glossy dark strip the stem disappears into.
  const w = MC_SLOT_HALF_WIDTH_M;
  parts.add('led', planeY(SURF + 0.003, 1, rect(MC_SLOT_X_M - w, z(MC_SLOT_D_M[0]), MC_SLOT_X_M + w, z(MC_SLOT_D_M[1]))), 'mcSlot');
  // Notch scale (mod): one mark per position, EB red, N green, the others white, and a white rule.
  const y = SURF + 0.004;
  const marks: [MaterialName, string, number][] = [];
  for (let n = EB_NOTCH; n <= MAX_POWER_NOTCH; n++) {
    const kind: [MaterialName, string] = n === EB_NOTCH ? ['red', 'cabRed'] : n === 0 ? ['green', 'mcGreen'] : ['cabMark', 'cabLamps'];
    marks.push([...kind, scaleMarkD(n)]);
  }
  for (const [m, mesh, d] of marks) {
    parts.add(m, planeY(y, 1, rect(MC_SCALE_X_M - 0.018, z(d - 0.0025), MC_SCALE_X_M + 0.018, z(d + 0.0025))), mesh);
  }
  const rx = MC_SCALE_X_M - 0.026;
  parts.add('cabMark', planeY(y, 1, rect(rx - 0.002, z(scaleMarkD(EB_NOTCH)), rx + 0.002, z(scaleMarkD(MAX_POWER_NOTCH)))), 'cabLamps');
  // Lit ring near the driver's corner of the plate (mod; purpose not known).
  const ring = circle(1.29, z(0.6), 0.02, 20);
  parts.add('cabMark', planeY(y, 1, ring, [circle(1.29, z(0.6), 0.015, 20)]), 'cabLamps');
}

/**
 * The handle around its pivot (+y up the stem, +z to the front): metal stem,
 * black cover where it leaves the slot, black T grip across.
 */
export function buildMasterHandle(f: CabFrame): Group {
  const parts = new Parts();
  const lift = SURF - MC_PIVOT_Y_M;
  parts.add('stainless', boxFromTo(-0.011, 0, -0.01, 0.011, MC_STEM_M, 0.01), 'mcStem');
  parts.add('black', boxFromTo(-0.022, lift + 0.005, -0.03, 0.022, lift + 0.04, 0.03), 'mcGrip');
  parts.add('black', cylinderX(0.016, MC_GRIP_M, 0, MC_STEM_M, 0, 16), 'mcGrip');
  const handle = parts.build(MASTER_HANDLE_NODE);
  handle.position.set(MC_SLOT_X_M, MC_PIVOT_Y_M, f.zFront - MC_PIVOT_D_M);
  return handle;
}
