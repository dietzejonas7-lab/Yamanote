/**
 * The E235-0 car models. Model axes: origin on top of rail, midway between
 * the coupling planes of a 20 m car; +z = front (towards car 11, which
 * leads the inner loop), +x = left in the direction of travel, metres.
 */
import { BODY_END_GAP_M, BODY_LENGTH_CAB_CAR_M } from '../../src/sim/e235Body.ts';
import { BOGIE_CENTRE_DISTANCE_M, CAR_LENGTH_M } from '../../src/sim/e235.ts';
import { CAB_SIDE_WINDOW, CREW_DOOR, CREW_DOOR_WINDOW, WINDOW_CORNER_M, cabCarSide, middleCarSide, type Opening, type SideLayout } from '../../src/sim/e235Side.ts';
import { MASK_DEPTH_M } from '../../src/sim/e235Front.ts';
import { AC_CAB_CAR_Z_M } from '../../src/sim/e235Equipment.ts';
import type { Group } from 'three';
import { addEnd, addRoof, openingOutline } from './body.ts';
import { addSides, type SideOpenings } from './sideWall.ts';
import { addBogie } from './bogie.ts';
import { addFront } from './front.ts';
import { Parts } from './parts.ts';
import { bodySection, type BodySection } from './profile.ts';
import { addAirConditioner } from './airConditioner.ts';
import { addCabRoofAntennas } from './antennas.ts';
import { addPantograph, addRoofCable } from './roof.ts';
import { MOTOR_CAR_BOXES, MOTOR_CAR_TANK, TRAILER_BOXES, TRAILER_TANK, addCoupler, addCrewSteps, addUnderfloor } from './underfloor.ts';

const REAR_END_Z = -CAR_LENGTH_M / 2 + BODY_END_GAP_M;
const BOGIE_Z = BOGIE_CENTRE_DISTANCE_M / 2;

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

/**
 * モハE235: motor car with the pantograph at its end towards car 1 (−z)
 * (Wikipedia ja E235系, formation table).
 */
export function buildMotorCarWithPantograph(): Group {
  const parts = new Parts();
  const s = bodySection();
  const zFront = -REAR_END_Z;
  addRoof(parts, s, REAR_END_Z, zFront);
  addSides(parts, s, REAR_END_Z, zFront, openings(middleCarSide(), REAR_END_Z));
  addEnd(parts, s, REAR_END_Z, -1);
  addEnd(parts, s, zFront, 1);
  runningGear(parts, s, true, 0);
  addPantograph(parts, s, -BOGIE_Z, 1);
  addRoofCable(parts, s, -BOGIE_Z, REAR_END_Z);
  addCoupler(parts, REAR_END_Z, -CAR_LENGTH_M / 2);
  addCoupler(parts, zFront, CAR_LENGTH_M / 2);
  return parts.build('E235-moha-E235');
}

/** クハE235: cab car leading the inner loop (car 11), cab at +z. */
export function buildCabCar(): Group {
  const parts = new Parts();
  const s = bodySection();
  const zFace = REAR_END_Z + BODY_LENGTH_CAB_CAR_M;
  const zCorner = zFace - MASK_DEPTH_M;
  const fromFront = (o: Opening): Opening => ({ ...o, u0: zFace - o.u1, u1: zFace - o.u0 });
  const side = openings(cabCarSide(), REAR_END_Z);
  side.windows.push(openingOutline(fromFront(CAB_SIDE_WINDOW), (z) => z, WINDOW_CORNER_M));
  side.crewDoor = {
    door: openingOutline(fromFront(CREW_DOOR), (z) => z, 0.03),
    window: openingOutline(fromFront(CREW_DOOR_WINDOW), (z) => z, 0.04),
  };
  addRoof(parts, s, REAR_END_Z, zCorner);
  addSides(parts, s, REAR_END_Z, zCorner, side);
  addEnd(parts, s, REAR_END_Z, -1);
  addFront(parts, s, zCorner, zFace);
  addCabRoofAntennas(parts, s, zFace);
  addCrewSteps(parts, s.halfWidth, zFace - CREW_DOOR.u1, zFace - CREW_DOOR.u0);
  runningGear(parts, s, false, AC_CAB_CAR_Z_M);
  addCoupler(parts, REAR_END_Z, -CAR_LENGTH_M / 2);
  return parts.build('E235-kuha-E235');
}
