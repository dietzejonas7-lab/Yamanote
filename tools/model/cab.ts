/**
 * The driver's cab as its own model, in the axes of the cab-car models
 * (origin on top of rail at the car centre, +z = front, +x = left): the game
 * places it with the same pose as the car body.
 */
import type { Group } from 'three';
import { addCabFurniture } from './cabDesk.ts';
import { addCabFittings } from './cabFittings.ts';
import { addCabRoom, cabFrame } from './cabRoom.ts';
import { CAB_CAR_FACE_Z } from './e235Cars.ts';
import { Parts } from './parts.ts';

export function buildCab(): Group {
  const parts = new Parts();
  const f = cabFrame(CAB_CAR_FACE_Z);
  addCabRoom(parts, f);
  addCabFurniture(parts, f);
  addCabFittings(parts, f);
  return parts.build('E235-cab');
}
