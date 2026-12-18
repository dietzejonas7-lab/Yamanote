/**
 * The driver's cab as its own model, in the axes of the cab-car models
 * (origin on top of rail at the car centre, +z = front, +x = left): the game
 * places it with the same pose as the car body.
 */
import type { Group } from 'three';
import { buildMasterHandle } from './cabController.ts';
import { addCabInterior } from './cabInterior.ts';
import { cabFrame } from './cabRoom.ts';
import { buildScreenAnchors } from './cabScreenAnchors.ts';
import { CAB_CAR_FACE_Z } from './e235Cars.ts';
import { Parts } from './parts.ts';
import { buildWipers } from './wiper.ts';

export function buildCab(): Group {
  const parts = new Parts();
  const f = cabFrame(CAB_CAR_FACE_Z);
  addCabInterior(parts, f);
  const cab = parts.build('E235-cab');
  // The wipers outside the windscreen: seen from the cab, turned by the game.
  cab.add(buildMasterHandle(f), ...buildScreenAnchors(f), ...buildWipers(CAB_CAR_FACE_Z));
  return cab;
}
