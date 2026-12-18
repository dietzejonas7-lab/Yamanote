/**
 * Passenger room of the E235 (no Three.js here). Heights are above the car
 * floor (FLOOR_HEIGHT_M) unless named `_Y`; lengths along the car are `u`,
 * metres from the rear body end, as in e235Side.ts.
 *
 * Sources: seat width 460 mm per person (Impress Travel Watch 2015-11-30,
 * Wikipedia (ja) 「JR東日本E235系電車」, read 14.12.2026); one free space and
 * priority seats in every car, translucent seat-end partitions joined with
 * the strap bars and stanchions as one curved "roll bar"; two 17-inch screens
 * above each door, one 21.5-inch screen above each end wall (same sources).
 * PLACEHOLDER(e235-interior): everything else after the TF3 mod screenshots
 * of the user (14.12.2026 car 1, 18.12.2026 middle cars), proportions after
 * the real car.
 */
import { DOOR_LEAVES_WIDTH_M } from './e235Body.ts';
import { cabCarSide, middleCarSide } from './e235Side.ts';
import { CAB_BACK_FROM_FACE_M } from './e235Cab.ts';

export const SEAT_WIDTH_M = 0.46;
/** Longest bench between two doors (7-seat long seat). */
export const BENCH_MAX_SEATS = 7;
/** Priority seats at the gangway end of the cab car (mod: three). */
export const PRIORITY_SEATS = 3;
/** Least room between a bench at the car end and the end wall. */
export const END_BENCH_GAP_M = 0.03;

/** Inner face of the side walls (|x|); the body narrows to 1.389 m at floor level. */
export const WALL_X_M = 1.38;
/** Side wall up to here, then a slope up to the flat ceiling (like the cab). */
export const WALL_TOP_Y = 3.15;
export const CEILING_Y = 3.36;
export const CEILING_HALF_WIDTH_M = 1.1;
/** End walls stand this far inside the body ends. */
export const END_WALL_M = 0.06;

export const SEAT = {
  /** Top of the cushion, depth from the wall, cushion thickness. */
  height: 0.43,
  depth: 0.5,
  thickness: 0.1,
  /** Back rest: foot and top (height, distance from the wall). */
  backFoot: { h: 0.45, d: 0.1 },
  backTop: { h: 0.8, d: 0.03 },
  backThickness: 0.06,
  /** Heater box under the cushion (cantilevered seat, open in front of it). */
  plinth: { h: 0.27, d: 0.36 },
} as const;
/** Room kept between a bench (with its partitions) and the door opening. */
export const BENCH_CLEARANCE_M = 0.2;

/** Seat-end partition, outline (distance from wall, height), and its thickness. */
export const PARTITION_OUTLINE: readonly (readonly [number, number])[] = [
  [0, 0.2],
  [0.5, 0.2],
  [0.64, 0.4],
  [0.64, 0.95],
  [0.42, 1.22],
  [0, 1.22],
];
export const PARTITION_THICKNESS_M = 0.025;

export const RACK = { height: 1.75, depth: 0.32, thickness: 0.03 } as const;
/** Strap bars along the car (|x|, height), straps hanging from them. */
export const STRAP_BAR = { x: 0.78, height: 1.97, radius: 0.016 } as const;
export const STRAP = { pitch: 0.26, band: 0.24, ring: 0.14, radius: 0.012 } as const;
export const POLE_RADIUS_M = 0.016;
/** Box above each door inside, carrying the two screens: depth from the wall. */
export const DOOR_HEADER_DEPTH_M = 0.12;
/** 17-inch (16:9) and 21.5-inch (16:9) screens: width, height. */
export const SCREEN_17_M = { width: 0.376, height: 0.212 } as const;
export const SCREEN_21_M = { width: 0.476, height: 0.268 } as const;
/** Gangway door in the end wall: half width, height. */
export const GANGWAY_DOOR_M = { half: 0.4, height: 1.9 } as const;
/** Free space: floor patch width from the wall, handrail heights. */
export const FREE_SPACE = { width: 1.0, rails: [0.75, 0.95] } as const;
/** Yellow mat in front of each door: depth from the wall line. */
export const DOOR_MAT_M = 0.35;

export type InteriorSide = 1 | -1;

export interface Bench {
  /** Seat extent along the car (u from the rear end). */
  u0: number;
  u1: number;
  seats: number;
  side: InteriorSide;
  priority: boolean;
}

export interface SaloonLayout {
  /** Passenger room along the car. */
  u0: number;
  u1: number;
  /** What closes the room at its front end (the rear end is always the gangway). */
  front: 'cab' | 'gangway';
  /** Door centres. */
  doors: number[];
  benches: Bench[];
  /** Free space at the rear end on this side (cab car only, as in the mod). */
  freeSpace?: { side: InteriorSide; u0: number; u1: number };
  /** Floor with pink stripes in front of the priority seats: along the car, across it (x, +x left, x0 < x1). */
  priorityFloor: { u0: number; u1: number; x0: number; x1: number };
}

const DOOR_HALF = DOOR_LEAVES_WIDTH_M / 2;

/** Seats between the doors: as many as fit, at most seven, centred in the gap; on both sides. */
function benchesBetweenDoors(doors: readonly number[]): Bench[] {
  const benches: Bench[] = [];
  for (let i = 0; i + 1 < doors.length; i++) {
    const a = doors[i]! + DOOR_HALF + BENCH_CLEARANCE_M;
    const b = doors[i + 1]! - DOOR_HALF - BENCH_CLEARANCE_M;
    const seats = Math.min(BENCH_MAX_SEATS, Math.floor((b - a) / SEAT_WIDTH_M + 1e-9));
    if (seats < 1) continue;
    const mid = (a + b) / 2;
    const half = (seats * SEAT_WIDTH_M) / 2;
    for (const side of [1, -1] as const) benches.push({ u0: mid - half, u1: mid + half, seats, side, priority: false });
  }
  return benches;
}

/** Seats that fit between the end wall at `wall` and the door clearance at `door`. */
function endSeats(wall: number, door: number): number {
  return Math.min(BENCH_MAX_SEATS, Math.floor((Math.abs(door - wall) - END_BENCH_GAP_M) / SEAT_WIDTH_M + 1e-9));
}

/**
 * Cab car: benches between the doors; at the gangway end priority seats on
 * the left (+x) side next to the door, the free space opposite
 * (PLACEHOLDER(e235-interior): sides after the mod screenshots). No seats
 * between the cab and its nearest door. `mirrored`: priority seats and free
 * space change sides (the second cab car, クハE234, mirrors the first).
 */
export function cabCarSaloon(mirrored = false): SaloonLayout {
  const layout = cabCarSide();
  const doors = [...layout.doors].sort((a, b) => a - b);
  const u0 = END_WALL_M;
  const u1 = layout.length - CAB_BACK_FROM_FACE_M - END_WALL_M;
  const benches = benchesBetweenDoors(doors);
  const side: InteriorSide = mirrored ? -1 : 1;
  const end = doors[0]! - DOOR_HALF - BENCH_CLEARANCE_M;
  benches.push({ u0: end - PRIORITY_SEATS * SEAT_WIDTH_M, u1: end, seats: PRIORITY_SEATS, side, priority: true });
  const freeSpace = { side: -side as InteriorSide, u0, u1: doors[0]! - DOOR_HALF };
  // Stripes from the edge of the free space across to the front of the priority seats.
  const xs = [-side * (WALL_X_M - FREE_SPACE.width), side * (WALL_X_M - SEAT.depth)];
  const priorityFloor = { u0, u1: freeSpace.u1, x0: Math.min(...xs), x1: Math.max(...xs) };
  return { u0, u1, front: 'cab', doors, benches, freeSpace, priorityFloor };
}

/**
 * Middle car (サハ, モハ; all alike, TF3 mod 18.12.2026): seven-seat benches
 * between the doors, three-seat benches at both ends, on both sides. At the
 * rear end both end benches are priority seats with the striped floor
 * between them. PLACEHOLDER(e235-interior): the real car also has a free
 * space at one end (Wikipedia (ja)); the mod shows none.
 */
export function middleCarSaloon(): SaloonLayout {
  const layout = middleCarSide();
  const doors = [...layout.doors].sort((a, b) => a - b);
  const u0 = END_WALL_M;
  const u1 = layout.length - END_WALL_M;
  const benches = benchesBetweenDoors(doors);
  const rear = doors[0]! - DOOR_HALF - BENCH_CLEARANCE_M;
  const front = doors[doors.length - 1]! + DOOR_HALF + BENCH_CLEARANCE_M;
  const nRear = endSeats(u0, rear);
  const nFront = endSeats(u1, front);
  for (const side of [1, -1] as const) {
    benches.push({ u0: rear - nRear * SEAT_WIDTH_M, u1: rear, seats: nRear, side, priority: true });
    benches.push({ u0: front, u1: front + nFront * SEAT_WIDTH_M, seats: nFront, side, priority: false });
  }
  const x = WALL_X_M - SEAT.depth;
  return { u0, u1, front: 'gangway', doors, benches, priorityFloor: { u0, u1: doors[0]! - DOOR_HALF, x0: -x, x1: x } };
}
