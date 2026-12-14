/**
 * The E235-0 car models. Model axes: origin on top of rail, midway between
 * the coupling planes of a 20 m car; +z = front (towards car 11, which
 * leads the inner loop), +x = left in the direction of travel, metres.
 */
import { BODY_END_GAP_M, BODY_LENGTH_CAB_CAR_M } from '../../src/sim/e235Body.ts';
import { BOGIE_CENTRE_DISTANCE_M, CAR_LENGTH_M } from '../../src/sim/e235.ts';
import { CAB_SIDE_WINDOW, CREW_DOOR, CREW_DOOR_WINDOW, WINDOW_CORNER_M, cabCarSide, middleCarSide, type Opening, type SideLayout } from '../../src/sim/e235Side.ts';
import { MASK_DEPTH_M } from '../../src/sim/e235Front.ts';
import { AC_CAB_CAR_Z_M, AC_MIDDLE_CAR_Z_M, CAB_E234_ROOF_ANTENNAS, CAB_ROOF_ANTENNAS, type RoofAntenna } from '../../src/sim/e235Equipment.ts';
import type { Group } from 'three';
import { addEnd, addRoof, openingOutline } from './body.ts';
import { addSides, type SideOpenings } from './sideWall.ts';
import { addBogie } from './bogie.ts';
import { addFront } from './front.ts';
import { buildMovingWiper } from './wiper.ts';
import { Parts } from './parts.ts';
import { bodySection, type BodySection } from './profile.ts';
import { addAirConditioner } from './airConditioner.ts';
import { addCabRoofAntennas } from './antennas.ts';
import { addPantograph } from './pantograph.ts';
import { addPantographRoof, addRoofEdgeStrips } from './roof.ts';
import { MOTOR_CAR_BOXES, MOTOR_CAR_TANK, TRAILER_BOXES, TRAILER_TANK, addCoupler, addCrewSteps, addUnderfloor } from './underfloor.ts';

const REAR_END_Z = -CAR_LENGTH_M / 2 + BODY_END_GAP_M;
const BOGIE_Z = BOGIE_CENTRE_DISTANCE_M / 2;
/** Front face of the body of a cab car (model z). */
export const CAB_CAR_FACE_Z = REAR_END_Z + BODY_LENGTH_CAB_CAR_M;

function openings(layout: SideLayout, zRear: number): SideOpenings {
  const zOf = (u: number) => zRear + u;
  return {
    windows: layout.windows.map((o) => openingOutline(o, zOf, WINDOW_CORNER_M)),
    doors: layout.doors.map(zOf),
  };
}

/** Bogies, underfloor equipment and the air-conditioning unit (centred at acZ). */
function runningGear(parts: Parts, s: BodySection, motor: boolean, acZ: number): void {
  addBogie(parts, -BOGIE_Z, motor);
  addBogie(parts, BOGIE_Z, motor);
  addUnderfloor(parts, motor ? MOTOR_CAR_BOXES : TRAILER_BOXES, motor ? MOTOR_CAR_TANK : TRAILER_TANK);
  addAirConditioner(parts, s, acZ);
}

/** Body shell of a middle car from REAR_END_Z to its front end, which it returns. */
function middleCarBody(parts: Parts, s: BodySection): number {
  const zFront = -REAR_END_Z;
  addRoof(parts, s, REAR_END_Z, zFront);
  addRoofEdgeStrips(parts, s, REAR_END_Z, zFront);
  addSides(parts, s, REAR_END_Z, zFront, openings(middleCarSide(), REAR_END_Z));
  addEnd(parts, s, REAR_END_Z, -1);
  addEnd(parts, s, zFront, 1);
  addCoupler(parts, REAR_END_Z, -CAR_LENGTH_M / 2);
  addCoupler(parts, zFront, CAR_LENGTH_M / 2);
  return zFront;
}

/**
 * モハE235 (car 9, behind car 10): motor car with the pantograph over the
 * bogie at its end towards the cab car (+z), as in the TF3 mod (car 3).
 */
export function buildMotorCarWithPantograph(): Group {
  const parts = new Parts();
  const s = bodySection();
  const zFront = middleCarBody(parts, s);
  runningGear(parts, s, true, AC_MIDDLE_CAR_Z_M);
  addPantograph(parts, s, BOGIE_Z, 1);
  addPantographRoof(parts, s, BOGIE_Z, zFront);
  return parts.build('E235-moha-E235');
}

/**
 * サハE235 (car 10, behind the cab car): trailer without pantograph (TF3 mod
 * car 2). PLACEHOLDER(e235-car10-door): the real car 10 has its door towards
 * car 11 moved inwards (≈ 690 mm); not yet in the side layout.
 */
export function buildTrailerCar(): Group {
  const parts = new Parts();
  const s = bodySection();
  middleCarBody(parts, s);
  runningGear(parts, s, false, AC_MIDDLE_CAR_Z_M);
  return parts.build('E235-saha-E235');
}

/** Cab car with its cab at +z; the two cab cars differ only in their antennas (TF3 mod). */
function cabCar(antennas: readonly RoofAntenna[], name: string): Group {
  const parts = new Parts();
  const s = bodySection();
  const zFace = CAB_CAR_FACE_Z;
  const zCorner = zFace - MASK_DEPTH_M;
  const fromFront = (o: Opening): Opening => ({ ...o, u0: zFace - o.u1, u1: zFace - o.u0 });
  const side = openings(cabCarSide(), REAR_END_Z);
  side.windows.push(openingOutline(fromFront(CAB_SIDE_WINDOW), (z) => z, WINDOW_CORNER_M));
  side.crewDoor = {
    door: openingOutline(fromFront(CREW_DOOR), (z) => z, 0.03),
    window: openingOutline(fromFront(CREW_DOOR_WINDOW), (z) => z, 0.04),
  };
  addRoof(parts, s, REAR_END_Z, zCorner);
  addRoofEdgeStrips(parts, s, REAR_END_Z, zCorner);
  addSides(parts, s, REAR_END_Z, zCorner, side);
  addEnd(parts, s, REAR_END_Z, -1);
  addFront(parts, s, zCorner, zFace);
  addCabRoofAntennas(parts, s, zFace, antennas);
  addCrewSteps(parts, s.halfWidth, zFace - CREW_DOOR.u1, zFace - CREW_DOOR.u0);
  runningGear(parts, s, false, AC_CAB_CAR_Z_M);
  addCoupler(parts, REAR_END_Z, -CAR_LENGTH_M / 2);
  const car = parts.build(name);
  car.add(buildMovingWiper(zFace));
  return car;
}

/** クハE235: cab car leading the inner loop (car 11), cab at +z. */
export function buildCabCar(): Group {
  return cabCar(CAB_ROOF_ANTENNAS, 'E235-kuha-E235');
}

/**
 * クハE234: cab car at the other end (car 1), modelled like car 11 with the
 * cab at +z; the train turns it round.
 */
export function buildCabCarE234(): Group {
  return cabCar(CAB_E234_ROOF_ANTENNAS, 'E235-kuha-E234');
}
