/**
 * The E259 car models (six-car set, src/sim/e259.ts). Static trains: built
 * merged (vertex colours, glass apart), a handful of draw calls per car.
 */
import type { Group } from 'three';
import {
  E259_BODY_LENGTH_CAB_M,
  E259_BODY_LENGTH_MIDDLE_M,
  E259_BOGIE_CENTRES_M,
  E259_CAB_CAR_LENGTH_M,
  E259_CAB_LENGTH_M,
  E259_DOOR_FROM_END_M,
  E259_END_GAP_M,
  E259_GREEN_SEAT_PITCH_M,
  E259_MIDDLE_CAR_LENGTH_M,
  E259_NOSE_LENGTH_M,
  E259_SEAT_PITCH_M,
} from '../../../src/sim/e259.ts';
import { BoxGeometry } from 'three';
import { addBogie } from '../bogie.ts';
import { cap } from '../loft.ts';
import { addPantograph } from '../pantograph.ts';
import { Parts } from '../parts.ts';
import { MOTOR_CAR_BOXES, MOTOR_CAR_TANK, TRAILER_BOXES, TRAILER_TANK, addCoupler, addUnderfloor } from '../underfloor.ts';
import { addNose } from './nose.ts';
import { type BandRing, e259Ring, loftBands } from './section.ts';
import { addCrewDoor, addDoor, addPanes } from './sides.ts';

/** Seat rows per pane of the window band (PLACEHOLDER(e259-side)). */
const ROWS_PER_PANE = 2;
const BELLOWS_M = { width: 1.1, bottom: 1.06, top: 3.05, depth: 0.22 };

/** End wall at z facing ±z, with gangway bellows and the coupler to zPlane. */
function addEnd(parts: Parts, ring: BandRing, z: number, facing: 1 | -1, zPlane: number): void {
  parts.add('nexWhite', cap(ring.pts, z, facing));
  const b = BELLOWS_M;
  const g = new BoxGeometry(b.width, b.top - b.bottom, b.depth);
  g.translate(0, (b.top + b.bottom) / 2, z + (facing * b.depth) / 2);
  parts.add('rubber', g);
  addCoupler(parts, z, zPlane);
}

function straightBody(parts: Parts, ring: BandRing, z0: number, z1: number): void {
  loftBands(parts, ring, [
    { pts: ring.pts, z: z0 },
    { pts: ring.pts, z: z1 },
  ]);
}

function runningGear(parts: Parts, zc: number, motor: boolean): void {
  for (const dz of [-1, 1]) addBogie(parts, zc + (dz * E259_BOGIE_CENTRES_M) / 2, motor);
  addUnderfloor(parts, motor ? MOTOR_CAR_BOXES : TRAILER_BOXES, motor ? MOTOR_CAR_TANK : TRAILER_TANK, zc);
}

function finish(parts: Parts, name: string): Group {
  return parts.buildMerged(name, ['glass']);
}

/** Intermediate car (モハE258/E259); `pantographs` 0, 1 (towards −z) or 2. */
export function buildE259MiddleCar(pantographs: 0 | 1 | 2, name: string): Group {
  const parts = new Parts();
  const ring = e259Ring();
  const zEnd = E259_BODY_LENGTH_MIDDLE_M / 2;
  straightBody(parts, ring, -zEnd, zEnd);
  for (const f of [-1, 1] as const) {
    addEnd(parts, ring, f * zEnd, f, (f * E259_MIDDLE_CAR_LENGTH_M) / 2);
    addDoor(parts, ring.section, f * (zEnd - E259_DOOR_FROM_END_M));
  }
  // 56 seats in 2+2 rows (ja): 14 rows, windows centred between the vestibules.
  addPanes(parts, ring.section, 0, 14 / ROWS_PER_PANE, ROWS_PER_PANE * E259_SEAT_PITCH_M - 0.1);
  runningGear(parts, 0, true);
  // PLACEHOLDER(e259-pantograph): position on the roof; the PS33D is drawn as the E235's PS33H.
  const zp = 6.4;
  if (pantographs >= 1) addPantograph(parts, ring.section, -zp, -1);
  if (pantographs === 2) addPantograph(parts, ring.section, zp, 1);
  return finish(parts, name);
}

/** Cab car, cab at +z: クハE258 (ordinary, 40 seats) or クロE259 (Green, 28 seats). */
export function buildE259CabCar(green: boolean, name: string): Group {
  const parts = new Parts();
  const ring = e259Ring();
  const zRearPlane = -E259_CAB_CAR_LENGTH_M / 2;
  const zRear = zRearPlane + E259_END_GAP_M;
  const zTip = zRear + E259_BODY_LENGTH_CAB_M;
  const zNose = zTip - E259_NOSE_LENGTH_M;
  straightBody(parts, ring, zRear, zNose);
  addNose(parts, ring, zNose, zTip, E259_CAB_CAR_LENGTH_M / 2);
  addEnd(parts, ring, zRear, -1, zRearPlane);
  const s = ring.section;
  // Cab room behind the nose with its side window and crew door, then the front vestibule.
  const zCab = zNose - E259_CAB_LENGTH_M;
  addPanes(parts, s, zNose - 0.55, 1, 0.8);
  addCrewDoor(parts, s, zCab + 0.05, zCab + 0.7);
  const zFrontDoor = zCab - E259_DOOR_FROM_END_M;
  addDoor(parts, s, zFrontDoor);
  // PLACEHOLDER(e259-side): Green car one door (front), ordinary cab car a second one at the rear;
  // seats behind the front vestibule, toilets / multi-purpose room at the rear end.
  if (!green) addDoor(parts, s, zRear + E259_DOOR_FROM_END_M);
  const pitch = green ? E259_GREEN_SEAT_PITCH_M : E259_SEAT_PITCH_M;
  const rows = green ? 10 : 10;
  const perPane = green ? 1 : ROWS_PER_PANE;
  const zSeats = zFrontDoor - E259_DOOR_FROM_END_M - 0.2;
  const length = rows * pitch;
  addPanes(parts, s, zSeats - length / 2, rows / perPane, perPane * pitch - 0.1);
  runningGear(parts, (zRear + zTip) / 2, false);
  return finish(parts, name);
}
