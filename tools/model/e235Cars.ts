/**
 * The E235-0 car models. Model axes: origin on top of rail, midway between
 * the coupling planes of a 20 m car; +z = front (towards car 11, which
 * leads the inner loop), +x = left in the direction of travel, metres.
 */
import { BODY_END_GAP_M, BODY_LENGTH_CAB_CAR_M } from '../../src/sim/e235Body.ts';
import { BOGIE_CENTRE_DISTANCE_M, CAR_LENGTH_M } from '../../src/sim/e235.ts';
import { CAB_SIDE_WINDOW, CREW_DOOR, sideDisplayFromFront, CREW_DOOR_WINDOW, WINDOW_CORNER_M, cabCarSide, middleCarSide, type Opening, type SideLayout } from '../../src/sim/e235Side.ts';
import { MASK_DEPTH_M } from '../../src/sim/e235Front.ts';
import { AC_CAB_CAR_Z_M, AC_MIDDLE_CAR_Z_M, CAB_E234_ROOF_ANTENNAS, CAB_ROOF_ANTENNAS, type RoofAntenna } from '../../src/sim/e235Equipment.ts';
import type { Group } from 'three';
import { addEnd, addRoof, openingOutline } from './body.ts';
import { addSaloonShell } from './saloon.ts';
import { addSaloonFittings } from './saloonFittings.ts';
import { cabCarSaloon, middleCarSaloon, type SaloonLayout } from '../../src/sim/e235Interior.ts';
import { GLASS_DEPTH_M, addSides, type SideOpenings } from './sideWall.ts';
import { addCabInterior } from './cabInterior.ts';
import { buildMasterHandle } from './cabController.ts';
import { cabFrame } from './cabRoom.ts';
import { addBogie, addSimpleBogie } from './bogie.ts';
import { addFront, ledDisplayAnchor } from './front.ts';
import { addSideDisplays } from './sideDetails.ts';
import { buildWipers, wiperGeoms } from './wiper.ts';
import { WIPERS } from '../../src/sim/e235Front.ts';
import { Parts } from './parts.ts';
import type { MaterialName } from './materials.ts';
import { bodySection, type BodySection, type Pt } from './profile.ts';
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

/**
 * Level of detail: 'full' near the camera, 'far' (simple bogies) from
 * LOD_FAR_M on (src/train/trainSet.ts). Body, front and roof are the same.
 */
export type Detail = 'full' | 'far';

/** Lit materials keep their own meshes in the merged far-view model. */
const LIT: readonly MaterialName[] = ['lamp', 'led', 'tailLamp'];

function finish(parts: Parts, name: string, detail: Detail): Group {
  return detail === 'far' ? parts.buildMerged(`${name}-far`, LIT) : parts.build(name);
}

/** Bogies, underfloor equipment and the air-conditioning unit (centred at acZ). */
function runningGear(parts: Parts, s: BodySection, motor: boolean, acZ: number, detail: Detail): void {
  for (const z of [-BOGIE_Z, BOGIE_Z]) {
    if (detail === 'far') addSimpleBogie(parts, z);
    else addBogie(parts, z, motor);
  }
  addUnderfloor(parts, motor ? MOTOR_CAR_BOXES : TRAILER_BOXES, motor ? MOTOR_CAR_TANK : TRAILER_TANK);
  addAirConditioner(parts, s, acZ);
}

/** Passenger room (near view only) seen through the side windows `windows`. */
function saloon(parts: Parts, s: BodySection, layout: SaloonLayout, windows: Pt[][]): void {
  parts.inside(() => {
    addSaloonShell(parts, s, layout, REAR_END_Z, windows);
    addSaloonFittings(parts, layout, REAR_END_Z);
  });
}

/** Body shell of a middle car from REAR_END_Z to its front end, which it returns. */
function middleCarBody(parts: Parts, s: BodySection, detail: Detail): number {
  const zFront = -REAR_END_Z;
  const side = openings(middleCarSide(), REAR_END_Z);
  side.seeThrough = detail === 'full';
  addRoof(parts, s, REAR_END_Z, zFront);
  addRoofEdgeStrips(parts, s, REAR_END_Z, zFront);
  addSides(parts, s, REAR_END_Z, zFront, side);
  if (detail === 'full') saloon(parts, s, middleCarSaloon(), side.windows);
  addEnd(parts, s, REAR_END_Z, -1, detail === 'far');
  addEnd(parts, s, zFront, 1, detail === 'far');
  addCoupler(parts, REAR_END_Z, -CAR_LENGTH_M / 2);
  addCoupler(parts, zFront, CAR_LENGTH_M / 2);
  return zFront;
}

/**
 * モハE235 (car 9, behind car 10): motor car with the pantograph over the
 * bogie at its end towards the cab car (+z), as in the TF3 mod (car 3).
 */
export function buildMotorCarWithPantograph(detail: Detail = 'full'): Group {
  const parts = new Parts();
  const s = bodySection();
  const zFront = middleCarBody(parts, s, detail);
  runningGear(parts, s, true, AC_MIDDLE_CAR_Z_M, detail);
  addPantograph(parts, s, BOGIE_Z, 1);
  addPantographRoof(parts, s, BOGIE_Z, zFront);
  return finish(parts, 'E235-moha-E235', detail);
}

/**
 * サハE235 (car 10, behind the cab car): trailer without pantograph (TF3 mod
 * car 2). PLACEHOLDER(e235-car10-door): the real car 10 has its door towards
 * car 11 moved inwards (≈ 690 mm); not yet in the side layout.
 */
export function buildTrailerCar(detail: Detail = 'full'): Group {
  const parts = new Parts();
  const s = bodySection();
  middleCarBody(parts, s, detail);
  runningGear(parts, s, false, AC_MIDDLE_CAR_Z_M, detail);
  return finish(parts, 'E235-saha-E235', detail);
}

/**
 * Cab car with its cab at +z; the two cab cars differ in their antennas (TF3
 * mod) and in the passenger room, which is `mirrored` in the second one.
 * Near by, the cab (as in cab.ts, without screens and driver) shows through
 * the windscreen and the cab side windows.
 */
function cabCar(antennas: readonly RoofAntenna[], name: string, detail: Detail, mirrored: boolean): Group {
  const parts = new Parts();
  const s = bodySection();
  const zFace = CAB_CAR_FACE_Z;
  const zCorner = zFace - MASK_DEPTH_M;
  const fromFront = (o: Opening): Opening => ({ ...o, u0: zFace - o.u1, u1: zFace - o.u0 });
  const side = openings(cabCarSide(), REAR_END_Z);
  const cabWindow = openingOutline(fromFront(CAB_SIDE_WINDOW), (z) => z, WINDOW_CORNER_M);
  side.windows.push(cabWindow);
  side.cabWindow = cabWindow;
  side.seeThrough = detail === 'full';
  side.crewDoor = {
    door: openingOutline(fromFront(CREW_DOOR), (z) => z, 0.03),
    window: openingOutline(fromFront(CREW_DOOR_WINDOW), (z) => z, 0.04),
  };
  addRoof(parts, s, REAR_END_Z, zCorner);
  addRoofEdgeStrips(parts, s, REAR_END_Z, zCorner);
  addSides(parts, s, REAR_END_Z, zCorner, side);
  if (detail === 'full') {
    saloon(parts, s, cabCarSaloon(mirrored), side.windows.filter((w) => w !== cabWindow));
    parts.inside(() => addCabInterior(parts, cabFrame(zFace), s.halfWidth - GLASS_DEPTH_M));
  }
  addEnd(parts, s, REAR_END_Z, -1, detail === 'far');
  addFront(parts, s, zCorner, zFace, detail === 'full');
  addCabRoofAntennas(parts, s, zFace, antennas);
  addCrewSteps(parts, s.halfWidth, zFace - CREW_DOOR.u1, zFace - CREW_DOOR.u0);
  runningGear(parts, s, false, AC_CAB_CAR_Z_M, detail);
  addCoupler(parts, REAR_END_Z, -CAR_LENGTH_M / 2);
  const displays = addSideDisplays(parts, s, zFace - sideDisplayFromFront());
  if (detail === 'far') {
    // Far away the wipers stay parked: part of the merged body.
    for (const w of WIPERS) parts.add('wheel', wiperGeoms(w, zFace), 'wiper');
    const far = finish(parts, name, detail);
    far.add(ledDisplayAnchor(zFace), ...displays);
    return far;
  }
  const car = parts.build(name);
  const handle = buildMasterHandle(cabFrame(zFace));
  handle.userData.interior = true;
  car.add(...buildWipers(zFace), handle, ledDisplayAnchor(zFace), ...displays);
  return car;
}

/** クハE235: cab car leading the inner loop (car 11), cab at +z. */
export function buildCabCar(detail: Detail = 'full'): Group {
  return cabCar(CAB_ROOF_ANTENNAS, 'E235-kuha-E235', detail, false);
}

/**
 * クハE234: cab car at the other end (car 1), modelled like car 11 with the
 * cab at +z; the train turns it round. Its passenger room is the mirror
 * image of car 11's (wish of the user, 18.12.2026).
 */
export function buildCabCarE234(detail: Detail = 'full'): Group {
  return cabCar(CAB_E234_ROOF_ANTENNAS, 'E235-kuha-E234', detail, true);
}
