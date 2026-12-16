/**
 * The E259 car models (six-car set, src/sim/e259.ts), after photos on
 * Wikimedia Commons; 2023 colours and shapes after the mod screenshots.
 * Static trains: built merged (vertex colours, glass apart), a handful of
 * draw calls per car.
 */
import type { Group } from 'three';
import {
  E259_BAND_FROM_DOOR_END_M,
  E259_BAND_FROM_FAR_END_M,
  E259_BODY_LENGTH_CAB_M,
  E259_BODY_LENGTH_MIDDLE_M,
  E259_CAB_CAR_LENGTH_M,
  E259_CREW_DOOR_FROM_TIP_M,
  E259_DOOR_FROM_END_M,
  E259_DOOR_WIDTH_M,
  E259_END_GAP_M,
  E259_FRONT_DOOR_FROM_TIP_M,
  E259_GREEN_SEAT_PITCH_M,
  E259_MIDDLE_CAR_LENGTH_M,
  E259_SEAT_PITCH_M,
} from '../../../src/sim/e259.ts';
import { cap, loft } from '../loft.ts';
import { addPantograph } from '../pantograph.ts';
import { Parts } from '../parts.ts';
import type { Pt } from '../profile.ts';
import { addCoupler } from '../underfloor.ts';
import { smoothstep } from './face.ts';
import { addDoorSigns, addFieldText, addSideMarks } from './lettering.ts';
import { addNose } from './nose.ts';
import { addCabRoof } from './roof.ts';
import { addSaloon } from './interior.ts';
import { type BandRing, type BodyRing, e259Ring, loftBands, uprightBottom } from './section.ts';
import { addDoor, addEndField, addWindowBand } from './sides.ts';
import { addE259RunningGear } from './underfloor.ts';

/** Pantographs this far from the car end (photos of モハE259-1 and -501). PLACEHOLDER(e259-pantograph). */
const PANTOGRAPH_FROM_END_M = 3.0;
/** Car ends round off over the last few cm; flat paint stops short of them. PLACEHOLDER(e259-body). */
const END_ROUND_M = 0.12;
const END_PAINT_M = 0.14;
/** Set number on the cab fronts. PLACEHOLDER(e259-lettering): the parked set is Ne001. */
export const E259_SET = 'Ne001';
/** Full-width gangway bellows: the body outline shrunk by this factor about the waist. */
const BELLOWS_SCALE = 0.93;
const BELLOWS_WAIST_M = 2.3;

/** The body ring drawn in towards the end of the car: k 0 (full) to 1 (end face). */
function endRing(pts: Pt[], k: number): Pt[] {
  return pts.map(([x, y]): Pt => [x * (1 - 0.025 * k), y - 0.06 * k * smoothstep(2.9, 3.7, y)]);
}

/** Body rings from z0 to z1 with rounded ends where `round` says so (−1 rear, +1 front). */
function bodyRings(ring: BandRing, z0: number, z1: number, round: (-1 | 1)[]): BodyRing[] {
  const rings: BodyRing[] = [{ pts: ring.pts, z: z0 }, { pts: ring.pts, z: z1 }];
  if (round.includes(-1)) {
    rings.splice(0, 1, { pts: endRing(ring.pts, 1), z: z0 }, { pts: endRing(ring.pts, 0.35), z: z0 + 0.04 }, { pts: ring.pts, z: z0 + END_ROUND_M });
  }
  if (round.includes(1)) {
    rings.splice(-1, 1, { pts: ring.pts, z: z1 - END_ROUND_M }, { pts: endRing(ring.pts, 0.35), z: z1 - 0.04 }, { pts: endRing(ring.pts, 1), z: z1 });
  }
  return rings;
}

/** End wall at z facing ±z, with the full-width gangway bellows and the coupler to zPlane. */
function addEnd(parts: Parts, ring: BandRing, z: number, facing: 1 | -1, zPlane: number): void {
  parts.add('nexWhite', cap(endRing(ring.pts, 1), z, facing));
  const scaled = (k: number) => ring.pts.map(([x, y]): Pt => [x * k, BELLOWS_WAIST_M + (y - BELLOWS_WAIST_M) * k]);
  const pts = scaled(BELLOWS_SCALE);
  const [za, zb] = facing > 0 ? [z - 0.05, zPlane] : [zPlane, z + 0.05];
  parts.add('rubber', loft([{ pts, z: za }, { pts, z: zb }]));
  // Folds of the bellows: low rounded ribs. PLACEHOLDER(e259-body): count and size.
  const rib = scaled(BELLOWS_SCALE + 0.008);
  for (const d of [0.06, 0.13, 0.2]) {
    const zc = z + facing * d;
    parts.add('rubber', loft([{ pts, z: zc - 0.015 }, { pts: rib, z: zc }, { pts, z: zc + 0.015 }], true, 89));
  }
  addCoupler(parts, z, zPlane);
}

/** Shared running gear and underframe in the E259's own greys. */
const E259_PARTS = { bogie: 'nexBogie', underfloor: 'nexUnder' } as const;

function finish(parts: Parts, name: string): Group {
  return parts.buildMerged(name, ['glass', 'nexWindow']);
}

/**
 * Intermediate car (モハE258/E259): one door per side at the `doorEnd`
 * (±z) end, window band, light grey field at the other end; `pantographs`
 * 0, 1 (at the far end, as on モハE259-1) or 2 (both ends, モハE259-501);
 * `number` the car number on its sides (e.g. モハE258-1).
 */
export function buildE259MiddleCar(doorEnd: 1 | -1, pantographs: 0 | 1 | 2, name: string, number: string): Group {
  const parts = new Parts(E259_PARTS);
  const ring = e259Ring();
  const s = ring.section;
  const e = E259_BODY_LENGTH_MIDDLE_M / 2;
  const d = doorEnd;
  const bandA = d * (e - E259_BAND_FROM_DOOR_END_M);
  const bandB = -d * (e - E259_BAND_FROM_FAR_END_M);
  const [b0, b1] = [Math.min(bandA, bandB), Math.max(bandA, bandB)];
  loftBands(parts, ring, bodyRings(ring, -e, e, [-1, 1]), {}, { z0: b0, z1: b1 });
  for (const f of [-1, 1] as const) addEnd(parts, ring, f * e, f, (f * E259_MIDDLE_CAR_LENGTH_M) / 2);
  addDoor(parts, s, d * (e - E259_DOOR_FROM_END_M));
  const panes = addWindowBand(parts, s, b0, b1, uprightBottom(ring), 3.4, d);
  // 56 seats (ja; car 5 has 54 with the wheelchair place, drawn like the others), facing car 6.
  addSaloon(parts, b0, b1, panes, { pitch: E259_SEAT_PITCH_M, rows: 14, green: false, facing: 1 });
  const far = -d * (e - END_PAINT_M);
  addEndField(parts, s, Math.min(far, bandB), Math.max(far, bandB));
  addFieldText(parts, s, Math.min(far, bandB), Math.max(far, bandB), false);
  addDoorSigns(parts, s, d * (e - E259_DOOR_FROM_END_M - E259_DOOR_WIDTH_M / 2), -d as 1 | -1, false);
  addSideMarks(parts, s, bandB, d, number);
  // モハE259 carries the inverter, モハE258 the static inverter and compressor (ja).
  addE259RunningGear(parts, 0, pantographs > 0 ? 'vvvf' : 'siv');
  const zp = e - PANTOGRAPH_FROM_END_M;
  if (pantographs >= 1) addPantograph(parts, s, -d * zp, -d as 1 | -1);
  if (pantographs === 2) addPantograph(parts, s, d * zp, d);
  return finish(parts, name);
}

/** Cab car, cab at +z: クハE258 (ordinary) or クロE259 (Green car); `number` as on the middle cars. */
export function buildE259CabCar(green: boolean, name: string, number: string): Group {
  const parts = new Parts(E259_PARTS);
  const ring = e259Ring();
  const s = ring.section;
  const zRearPlane = -E259_CAB_CAR_LENGTH_M / 2;
  const zRear = zRearPlane + E259_END_GAP_M;
  const zTip = zRear + E259_BODY_LENGTH_CAB_M;
  const zDoor = zTip - E259_FRONT_DOOR_FROM_TIP_M;
  // PLACEHOLDER(e259-side): window band and the rear end (toilets / multi-purpose room, grey field).
  const bandFront = zDoor - (E259_BAND_FROM_DOOR_END_M - E259_DOOR_FROM_END_M);
  const bandRear = zRear + (green ? 4.2 : 3.0);
  const zCanopy = addNose(parts, ring, zTip, E259_CAB_CAR_LENGTH_M / 2, E259_SET);
  // Carmine roof all along; over the doors the shoulder is light grey up to the canopy.
  loftBands(parts, ring, bodyRings(ring, zRear, bandFront, [-1]), {}, { z0: bandRear, z1: bandFront });
  loftBands(parts, ring, bodyRings(ring, bandFront, zCanopy, []), { fillet: 'nexGrey' });
  addEnd(parts, ring, zRear, -1, zRearPlane);

  addDoor(parts, s, zDoor);
  addDoor(parts, s, zTip - E259_CREW_DOOR_FROM_TIP_M, 0.6, 3.0, true);
  const panes = addWindowBand(parts, s, bandRear, bandFront, uprightBottom(ring), green ? 3.0 : 3.4, 1);
  // Green car 28 seats at 1,160 mm, car 1 40 seats (ja); car 1 stands turned, so its seats face −z.
  const saloon = green ? { pitch: E259_GREEN_SEAT_PITCH_M, rows: 7 } : { pitch: E259_SEAT_PITCH_M, rows: 10 };
  addSaloon(parts, bandRear, bandFront, panes, { ...saloon, green, facing: green ? 1 : -1 });
  let fieldEnd = bandRear;
  if (!green) {
    const zRearDoor = zRear + E259_DOOR_FROM_END_M + 0.9;
    addDoor(parts, s, zRearDoor);
    addDoorSigns(parts, s, zRearDoor + E259_DOOR_WIDTH_M / 2, 1, false);
    fieldEnd = zRearDoor - E259_DOOR_WIDTH_M / 2 - 0.1;
  }
  addEndField(parts, s, zRear + END_PAINT_M, fieldEnd);
  addFieldText(parts, s, zRear + END_PAINT_M, fieldEnd, green);
  addDoorSigns(parts, s, zDoor - E259_DOOR_WIDTH_M / 2, -1, green);
  addSideMarks(parts, s, bandRear, 1, number);
  addCabRoof(parts, s, zTip);
  // Compressors on the even-numbered cars, so on the Green car (6) but not on car 1 (ja).
  addE259RunningGear(parts, (zRear + zTip) / 2, green ? 'cabCompressor' : 'cab');
  return finish(parts, name);
}
