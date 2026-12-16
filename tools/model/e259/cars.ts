/**
 * The E259 car models (six-car set, src/sim/e259.ts), after photos on
 * Wikimedia Commons. Static trains: built merged (vertex colours, glass
 * apart), a handful of draw calls per car.
 */
import { BoxGeometry, type Group } from 'three';
import {
  E259_BAND_FROM_DOOR_END_M,
  E259_BAND_FROM_FAR_END_M,
  E259_BODY_LENGTH_CAB_M,
  E259_BODY_LENGTH_MIDDLE_M,
  E259_BOGIE_CENTRES_M,
  E259_CAB_CAR_LENGTH_M,
  E259_CREW_DOOR_FROM_TIP_M,
  E259_DOOR_FROM_END_M,
  E259_END_GAP_M,
  E259_END_WINDOW_FROM_END_M,
  E259_FRONT_DOOR_FROM_TIP_M,
  E259_MIDDLE_CAR_LENGTH_M,
  E259_NOSE_LENGTH_M,
} from '../../../src/sim/e259.ts';
import { addBogie } from '../bogie.ts';
import { cap } from '../loft.ts';
import { addPantograph } from '../pantograph.ts';
import { Parts } from '../parts.ts';
import { MOTOR_CAR_BOXES, MOTOR_CAR_TANK, TRAILER_BOXES, TRAILER_TANK, addCoupler, addUnderfloor } from '../underfloor.ts';
import { addNose } from './nose.ts';
import { type BandRing, e259Ring, loftBands } from './section.ts';
import { addDoor, addSmallWindow, addWindowBand } from './sides.ts';

const BELLOWS_M = { width: 1.1, bottom: 1.06, top: 3.0, depth: 0.22 };
/** Pantographs this far from the car end (photos of モハE259-1 and -501). PLACEHOLDER(e259-pantograph). */
const PANTOGRAPH_FROM_END_M = 3.0;
/** The carmine roof of a cab car ends over the front door, slanting back towards the crown. */
const RED_CUT_SLANT = 1.6;

/** End wall at z facing ±z, with gangway bellows and the coupler to zPlane. */
function addEnd(parts: Parts, ring: BandRing, z: number, facing: 1 | -1, zPlane: number): void {
  parts.add('nexWhite', cap(ring.pts, z, facing));
  const b = BELLOWS_M;
  const g = new BoxGeometry(b.width, b.top - b.bottom, b.depth);
  g.translate(0, (b.top + b.bottom) / 2, z + (facing * b.depth) / 2);
  parts.add('rubber', g);
  addCoupler(parts, z, zPlane);
}

function runningGear(parts: Parts, zc: number, motor: boolean): void {
  for (const dz of [-1, 1]) addBogie(parts, zc + (dz * E259_BOGIE_CENTRES_M) / 2, motor);
  addUnderfloor(parts, motor ? MOTOR_CAR_BOXES : TRAILER_BOXES, motor ? MOTOR_CAR_TANK : TRAILER_TANK, zc);
}

function finish(parts: Parts, name: string): Group {
  return parts.buildMerged(name, ['glass']);
}

/**
 * Intermediate car (モハE258/E259): one door per side at the `doorEnd`
 * (±z) end, window band, small window at the other end; `pantographs` 0,
 * 1 (at the far end, as on モハE259-1) or 2 (both ends, モハE259-501).
 */
export function buildE259MiddleCar(doorEnd: 1 | -1, pantographs: 0 | 1 | 2, name: string): Group {
  const parts = new Parts();
  const ring = e259Ring();
  const s = ring.section;
  const e = E259_BODY_LENGTH_MIDDLE_M / 2;
  loftBands(parts, ring, [
    { pts: ring.pts, z: -e },
    { pts: ring.pts, z: e },
  ]);
  for (const f of [-1, 1] as const) addEnd(parts, ring, f * e, f, (f * E259_MIDDLE_CAR_LENGTH_M) / 2);
  const d = doorEnd;
  addDoor(parts, s, d * (e - E259_DOOR_FROM_END_M));
  const bandA = d * (e - E259_BAND_FROM_DOOR_END_M);
  const bandB = -d * (e - E259_BAND_FROM_FAR_END_M);
  addWindowBand(parts, s, Math.min(bandA, bandB), Math.max(bandA, bandB));
  addSmallWindow(parts, s, -d * (e - E259_END_WINDOW_FROM_END_M), 2.55, 0.34, 0.8);
  runningGear(parts, 0, true);
  const zp = e - PANTOGRAPH_FROM_END_M;
  if (pantographs >= 1) addPantograph(parts, s, -d * zp, -d as 1 | -1);
  if (pantographs === 2) addPantograph(parts, s, d * zp, d);
  return finish(parts, name);
}

/** Cab car, cab at +z: クハE258 (ordinary) or クロE259 (Green car). */
export function buildE259CabCar(green: boolean, name: string): Group {
  const parts = new Parts();
  const ring = e259Ring();
  const s = ring.section;
  const zRearPlane = -E259_CAB_CAR_LENGTH_M / 2;
  const zRear = zRearPlane + E259_END_GAP_M;
  const zTip = zRear + E259_BODY_LENGTH_CAB_M;
  const zNose = zTip - E259_NOSE_LENGTH_M;
  const zDoor = zTip - E259_FRONT_DOOR_FROM_TIP_M;
  // Carmine roof up to over the front door, white roof over the cab; the cut slants back.
  const yShoulder = ring.pts[ring.shoulderRight]![1];
  const zCut = zDoor - 0.6;
  const cut = ring.pts.map(([, y]) => zCut - RED_CUT_SLANT * Math.max(0, y - yShoulder));
  loftBands(parts, ring, [
    { pts: ring.pts, z: zRear },
    { pts: ring.pts, z: cut },
  ]);
  loftBands(parts, ring, [
    { pts: ring.pts, z: cut },
    { pts: ring.pts, z: zNose },
  ], 'nexWhite');
  addNose(parts, ring, zNose, zTip, E259_CAB_CAR_LENGTH_M / 2);
  addEnd(parts, ring, zRear, -1, zRearPlane);

  // Passenger door, crew door with its window, cab side window high up behind the nose.
  addDoor(parts, s, zDoor);
  addDoor(parts, s, zTip - E259_CREW_DOOR_FROM_TIP_M, 0.6, 3.0);
  addSmallWindow(parts, s, zNose - 0.35, 2.95, 0.55, 0.42);
  // PLACEHOLDER(e259-side): window band and the rear end (toilets / multi-purpose room, logo field).
  const bandFront = zDoor - (E259_BAND_FROM_DOOR_END_M - E259_DOOR_FROM_END_M);
  const bandRear = zRear + (green ? 4.2 : 3.0);
  addWindowBand(parts, s, bandRear, bandFront, green ? 3.0 : 3.4);
  addSmallWindow(parts, s, zRear + E259_END_WINDOW_FROM_END_M + 0.4, 2.55, 0.34, 0.8);
  if (!green) addDoor(parts, s, zRear + E259_DOOR_FROM_END_M + 0.9);
  runningGear(parts, (zRear + zTip) / 2, false);
  return finish(parts, name);
}

