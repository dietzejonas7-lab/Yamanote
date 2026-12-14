/**
 * The driver's cab as its own model, in the axes of the cab-car models
 * (origin on top of rail at the car centre, +z = front, +x = left): the game
 * places it with the same pose as the car body.
 */
import type { Group } from 'three';
import { addCabCabinet } from './cabCabinet.ts';
import { addMasterControllerPlate, buildMasterHandle } from './cabController.ts';
import { addCabDesk } from './cabDesk.ts';
import { addCabFittings } from './cabFittings.ts';
import { addCabRoom, cabFrame } from './cabRoom.ts';
import { buildScreenAnchors } from './cabScreenAnchors.ts';
import { addCabSeat } from './cabSeat.ts';
import { CAB_CAR_FACE_Z } from './e235Cars.ts';
import { Parts } from './parts.ts';
import { buildMovingWiper } from './wiper.ts';

export function buildCab(): Group {
  const parts = new Parts();
  const f = cabFrame(CAB_CAR_FACE_Z);
  addCabRoom(parts, f);
  addCabDesk(parts, f);
  addCabCabinet(parts, f);
  addCabSeat(parts, f);
  addCabFittings(parts, f);
  addMasterControllerPlate(parts, f);
  const cab = parts.build('E235-cab');
  // The moving wiper outside the windscreen: seen from the cab, turned by the game.
  cab.add(buildMasterHandle(f), ...buildScreenAnchors(f), buildMovingWiper(CAB_CAR_FACE_Z));
  return cab;
}
