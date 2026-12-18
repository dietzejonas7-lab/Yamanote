/**
 * Side layout of the 209-500 cars: doors and windows along the body, u in
 * metres from the rear body end (−z) towards the front (+z; on a cab car
 * the cab, front face at u = S209_BODY_LENGTH_M). Values: src/sim/s209.ts.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */
import {
  S209_BODY_LENGTH_M,
  S209_CAB_FRONT_DOOR_CENTRE_M,
  S209_CREW_DOOR_FROM_FRONT_M,
  S209_DOOR_FIRST_CENTRE_M,
  S209_DOOR_PITCH_M,
  S209_END_WINDOW_M,
  S209_MULLION_SHARE,
  S209_SIX_SEAT_WINDOW_WIDTH_M,
  S209_WINDOW_WIDTH_M,
} from './s209.ts';

export interface S209Window {
  u0: number;
  u1: number;
  /** Mullion of the lowering panel (u), if the window has one. */
  mullion?: number;
}

export interface S209Side {
  /** Passenger door centres, increasing. */
  doors: number[];
  windows: S209Window[];
  /** Crew door (cab cars): u0, u1. */
  crewDoor?: [number, number];
  /** Centre of the side destination display. */
  display: number;
}

/** Window of width w centred between two door centres, with its mullion towards +u. */
function between(a: number, b: number, w: number): S209Window {
  const c = (a + b) / 2;
  return { u0: c - w / 2, u1: c + w / 2, mullion: c + w / 2 - S209_MULLION_SHARE * w };
}

function endWindow(atFront: boolean): S209Window {
  const [a, b] = S209_END_WINDOW_M;
  return atFront ? { u0: S209_BODY_LENGTH_M - b, u1: S209_BODY_LENGTH_M - a } : { u0: a, u1: b };
}

/** Middle car: four doors on the standard pitch, three big windows, a small one at each end. */
export function s209MiddleSide(): S209Side {
  const doors = [0, 1, 2, 3].map((i) => S209_DOOR_FIRST_CENTRE_M + i * S209_DOOR_PITCH_M);
  const windows = [endWindow(false)];
  for (let i = 0; i + 1 < doors.length; i++) windows.push(between(doors[i]!, doors[i + 1]!, S209_WINDOW_WIDTH_M));
  windows.push(endWindow(true));
  return { doors, windows, display: (doors[1]! + doors[2]!) / 2 };
}

/**
 * Cab car: three doors as on a middle car from the rear end, the fourth
 * closer to them (six-seat bay with a narrower window), then the crew door.
 */
export function s209CabSide(): S209Side {
  const doors = [0, 1, 2].map((i) => S209_DOOR_FIRST_CENTRE_M + i * S209_DOOR_PITCH_M);
  doors.push(S209_CAB_FRONT_DOOR_CENTRE_M);
  const windows = [endWindow(false)];
  for (let i = 0; i + 1 < doors.length; i++) {
    windows.push(between(doors[i]!, doors[i + 1]!, i === 2 ? S209_SIX_SEAT_WINDOW_WIDTH_M : S209_WINDOW_WIDTH_M));
  }
  const [f0, f1] = S209_CREW_DOOR_FROM_FRONT_M;
  return { doors, windows, crewDoor: [S209_BODY_LENGTH_M - f1, S209_BODY_LENGTH_M - f0], display: (doors[1]! + doors[2]!) / 2 };
}
