/**
 * Window and door layout of the E235-0 car sides, measured on free photos
 * (docs/E235_DIMENSIONS.md, photos C2 and C4; ≈ ±3 cm). Positions `u` are
 * metres along the body from one end; heights above the top of rail.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */
import { BODY_LENGTH_CAB_CAR_M, BODY_LENGTH_M, doorCentres } from './e235Body.ts';

/** A rectangular opening in the car side. */
export interface Opening {
  u0: number;
  u1: number;
  bottom: number;
  top: number;
}

// PLACEHOLDER(e235-side-layout): all values in this file.
/** Passenger windows (between the doors and at the car ends). */
export const WINDOW_BOTTOM_M = 1.9;
export const WINDOW_TOP_M = 2.86;
/** Window between two doors of a middle car, centred between them. */
export const WINDOW_WIDE_M = 2.08;
/** Window between two doors of the cab car (photo C4). */
export const WINDOW_WIDE_CAB_CAR_M = 2.04;
/** End window: distance of its edges from the body end. */
export const END_WINDOW_FROM_END_M: [number, number] = [0.17, 0.93];
/** Corner radius of all side windows (photo: clearly rounded, size unknown). */
export const WINDOW_CORNER_M = 0.06;

/** Cab car, measured from the front of the body (photo C4). */
export const CAB_DOOR_CENTRES_FROM_FRONT_M = [3.69, 7.35, 12.29, 17.23];
export const CAB_SIDE_WINDOW: Opening = { u0: 0.33, u1: 1.17, bottom: 2.35, top: 2.97 };
export const CREW_DOOR: Opening = { u0: 1.2, u1: 1.98, bottom: 1.14, top: 2.97 };
/** Window of the crew door; its width is not measured: door width − 2 × 0.1 m. */
export const CREW_DOOR_WINDOW: Opening = { u0: 1.3, u1: 1.88, bottom: 2.09, top: 2.83 };
/** Narrow window between the first and the second door of the cab car. */
export const CAB_NARROW_WINDOW: Opening = { u0: 5.3, u1: 6.05, bottom: WINDOW_BOTTOM_M, top: WINDOW_TOP_M };
/** The green of the front mask continues this far onto the car side. */
export const FRONT_GREEN_WRAP_M = 0.17;

function centred(u: number, width: number): Opening {
  return { u0: u - width / 2, u1: u + width / 2, bottom: WINDOW_BOTTOM_M, top: WINDOW_TOP_M };
}

function endWindows(length: number): Opening[] {
  const [a, b] = END_WINDOW_FROM_END_M;
  return [
    { u0: a, u1: b, bottom: WINDOW_BOTTOM_M, top: WINDOW_TOP_M },
    { u0: length - b, u1: length - a, bottom: WINDOW_BOTTOM_M, top: WINDOW_TOP_M },
  ];
}

/** Side layout of one car: door centres and windows, `u` from one end. */
export interface SideLayout {
  length: number;
  doors: number[];
  windows: Opening[];
}

/** Middle car (both sides alike, symmetric). */
export function middleCarSide(): SideLayout {
  const doors = doorCentres();
  const windows = endWindows(BODY_LENGTH_M);
  for (let i = 0; i + 1 < doors.length; i++) {
    windows.push(centred((doors[i]! + doors[i + 1]!) / 2, WINDOW_WIDE_M));
  }
  return { length: BODY_LENGTH_M, doors, windows };
}

/**
 * Passenger part of a cab car, `u` from the rear end of the body (the cab is
 * at u = BODY_LENGTH_CAB_CAR_M). Cab side window and crew door: see above.
 */
export function cabCarSide(): SideLayout {
  const length = BODY_LENGTH_CAB_CAR_M;
  const doors = CAB_DOOR_CENTRES_FROM_FRONT_M.map((u) => length - u).reverse();
  const narrow = CAB_NARROW_WINDOW;
  const windows: Opening[] = [
    endWindows(length)[0]!,
    { ...narrow, u0: length - narrow.u1, u1: length - narrow.u0 },
  ];
  for (let i = 0; i + 2 < doors.length; i++) {
    windows.push(centred((doors[i]! + doors[i + 1]!) / 2, WINDOW_WIDE_CAB_CAR_M));
  }
  return { length, doors, windows };
}
