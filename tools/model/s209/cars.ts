/**
 * The 209-500 car models (Musashino Line set, src/sim/s209.ts) after the
 * user's mod screenshots with the real dimensions. Model axes as for the
 * E235: origin on top of rail midway between the coupling planes, +z = the
 * cab end of a cab car (car 1 end of the middle cars), +x = left. No
 * passenger room or cab inside: the windows are dark glass. Static trains:
 * built merged (vertex colours; glass and lamps apart), few draw calls.
 */
import type { Group } from 'three';
import { S209_BOGIE_CENTRES_M, S209_CAR_LENGTH_M, S209_END_GAP_M } from '../../../src/sim/s209.ts';
import { FACE_TOP_M, MASK_DEPTH_M } from '../../../src/sim/s209Front.ts';
import { s209CabSide, s209MiddleSide } from '../../../src/sim/s209Side.ts';
import { addAirConditioner } from '../airConditioner.ts';
import { addBogie } from '../bogie.ts';
import { addEnd, addRoof } from '../body.ts';
import type { MaterialName } from '../materials.ts';
import { addPantograph } from '../pantograph.ts';
import { Parts } from '../parts.ts';
import type { BodySection } from '../profile.ts';
import { addPantographRoof } from '../roof.ts';
import { addCoupler, addUnderfloor } from '../underfloor.ts';
import { addS209Front, faceZ } from './front.ts';
import { addCabAntennas, addVentilator } from './roof.ts';
import { s209Section } from './section.ts';
import { addS209Sides } from './sides.ts';
import { S209_BOXES, addS209CrewSteps, addS209UnderFront } from './under.ts';

const REAR_Z = -S209_CAR_LENGTH_M / 2 + S209_END_GAP_M;
const FRONT_Z = -REAR_Z;
const PLANE_Z = S209_CAR_LENGTH_M / 2;
const BOGIE_Z = S209_BOGIE_CENTRES_M / 2;
// PLACEHOLDER(s209-roof): the air conditioner is the E235's unit (user, 18.12.2026), centred on the car (mod ≈);
// the box ventilator of the middle cars this far from their +z end (mod ≈).
const AC_Z_M = 0;
const VENTILATOR_FROM_END_M = 3.3;

/** Shared parts in the 209's own colours (mod: brown bogies, beige-brown boxes, black coupler). */
const RECOLOR: Partial<Record<MaterialName, MaterialName>> = { bogie: 's209Bogie', underfloor: 's209Under', coupler: 'rubber' };
/** Kept apart in the merged model: glossy glass, and the lamps the game lights. */
const KEEP: readonly MaterialName[] = ['glass', 'lamp', 'tailLamp'];

type Gear = keyof typeof S209_BOXES;

function runningGear(parts: Parts, s: BodySection, gear: Gear): void {
  for (const z of [-BOGIE_Z, BOGIE_Z]) addBogie(parts, z, gear === 'motor' || gear === 'motor2');
  const u = S209_BOXES[gear];
  addUnderfloor(parts, u.boxes, u.tank);
  addAirConditioner(parts, s, AC_Z_M);
}

function middleCar(gear: Gear, pantograph: boolean, name: string): Group {
  const parts = new Parts(RECOLOR);
  const s = s209Section();
  addRoof(parts, s, REAR_Z, FRONT_Z);
  addS209Sides(parts, s, REAR_Z, FRONT_Z, REAR_Z, s209MiddleSide());
  for (const [z, facing] of [[REAR_Z, -1], [FRONT_Z, 1]] as const) {
    addEnd(parts, s, z, facing);
    addCoupler(parts, z, facing * PLANE_Z);
  }
  runningGear(parts, s, gear);
  addVentilator(parts, s, FRONT_Z - VENTILATOR_FROM_END_M);
  if (pantograph) {
    // Over the bogie at the end away from car 1 (mod: car 2, towards car 3).
    addPantograph(parts, s, -BOGIE_Z, -1);
    addPantographRoof(parts, s, -BOGIE_Z, REAR_Z);
  }
  return parts.buildMerged(name, KEEP);
}

/** モハ209-500 (cars 2 and 6): motor car with the pantograph (en: one on each M car). */
export function buildS209Moha209(): Group {
  return middleCar('motor', true, 'S209-moha209');
}

/** モハ208-500 (cars 3 and 7): motor car with the auxiliary supply and compressor (ja: SIV, CP). */
export function buildS209Moha208(): Group {
  return middleCar('motor2', false, 'S209-moha208');
}

/** サハ209-500 (cars 4 and 5). */
export function buildS209Saha(): Group {
  return middleCar('trailer', false, 'S209-saha209');
}

/**
 * クハ209-500 / クハ208-500 (cars 1 and 8), cab at +z; one model for both,
 * the set turns car 8 round.
 */
export function buildS209Kuha(): Group {
  const parts = new Parts(RECOLOR);
  const s = s209Section();
  const zTip = FRONT_Z;
  const zJoint = zTip - MASK_DEPTH_M;
  const side = s209CabSide();
  addRoof(parts, s, REAR_Z, zJoint);
  addS209Sides(parts, s, REAR_Z, zJoint, REAR_Z, side);
  addS209Front(parts, s, zJoint, zTip);
  addS209UnderFront(parts, zTip);
  addEnd(parts, s, REAR_Z, -1);
  addCoupler(parts, REAR_Z, -PLANE_Z);
  const [c0, c1] = side.crewDoor!;
  addS209CrewSteps(parts, s.halfWidth, REAR_Z + c0, REAR_Z + c1);
  runningGear(parts, s, 'cab');
  addCabAntennas(parts, s, faceZ(zTip, FACE_TOP_M));
  return parts.buildMerged('S209-kuha209', KEEP);
}
