/**
 * Driver's cab of the E235-0 (both cab cars alike), modelled 1:1 after the
 * TF3 mod with proportions fitted to the real body (user decision
 * 14.12.2026: "1:1 wie im Mod, nur die Proportionen passend"). Sizes are read
 * off the mod screenshots with the windscreen, the crew door and the body
 * width as scale. Heights above the top of rail; `d` = metres behind the
 * inside of the front wall; x from the centre line, +x = left in the
 * direction of travel (driver's side).
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */
import { FLOOR_HEIGHT_M } from './e235Body.ts';

// PLACEHOLDER(e235-cab): all values in this file unless a source is named.

/**
 * Walkway floor at the floor height of the car (1.13 m): the crew doors
 * start at 1.14 m on the outside (e235Side.ts).
 */
export const CAB_FLOOR_M = FLOOR_HEIGHT_M;
/** Raised driver's platform under the seat (one step, mod). */
export const DRIVER_PLATFORM_M = CAB_FLOOR_M + 0.3;
/** Inside of the front wall and of the back wall, behind the front face; side walls; flat ceiling. */
export const CAB_FRONT_FROM_FACE_M = 0.12;
/** Mod: a switch panel fits between the crew door and the back wall. */
export const CAB_BACK_FROM_FACE_M = 2.5;
export const CAB_HALF_WIDTH_M = 1.4;
export const CAB_CEILING_M = 3.36;
/** Side walls turn into the ceiling with a sloped strip: wall top, where the flat ceiling starts. */
export const CAB_WALL_TOP_M = 3.15;
export const CAB_CEILING_HALF_WIDTH_M = 1.1;

/** Windscreen opening seen from inside (matches the outside: 2.195–3.236 m). */
export const CAB_WINDSCREEN_HALF_WIDTH_M = 1.28;
/** Overhead console along the windscreen top: depth, height of its lower back edge. */
export const OVERHEAD_DEPTH_M = 0.55;
export const OVERHEAD_LOW_M = 3.16;

/** Driver's desk from the left wall: x range, dashboard height under the windscreen. */
export const DESK_X_M: readonly [number, number] = [0.36, 1.4];
export const DASHBOARD_M = 2.18;
/** Work surface: height (a little above the cabinet top, mod), front lip behind the front wall. */
export const DESK_SURFACE_M = 2.1;
export const DESK_LIP_M = 0.68;
/**
 * Black instrument housing standing on the desk (mod): x range, top height,
 * top from/to behind the front wall, face inclined towards the driver.
 * The visible windscreen above it is ~0.9 m high, as on photo R1.
 */
export const HOUSING_X_M: readonly [number, number] = [0.24, 1.32];
export const HOUSING_TOP_M = 2.36;
export const HOUSING_TOP_D_M: readonly [number, number] = [0.15, 0.25];
export const HOUSING_TILT_DEG = 60;

export type FaceItemKind = 'screen' | 'buttons' | 'gauge';
/** The two screens: speed display (left) and train information monitor (TIMS, centre). */
export type CabScreenId = 'speed' | 'info';
/**
 * Items on the housing face, left to right as the driver sees them (mod):
 * dark screen, column with red/yellow buttons, TIMS screen, red-ring gauge
 * panel. Centre x, width, height along the face.
 */
export interface FaceItem {
  kind: FaceItemKind;
  x: number;
  w: number;
  h: number;
  screen?: CabScreenId;
}
export const FACE_ITEMS: readonly FaceItem[] = [
  { kind: 'screen', screen: 'speed', x: 1.09, w: 0.29, h: 0.19 },
  { kind: 'buttons', x: 0.89, w: 0.07, h: 0.19 },
  { kind: 'screen', screen: 'info', x: 0.655, w: 0.36, h: 0.22 },
  { kind: 'gauge', x: 0.345, w: 0.1, h: 0.18 },
];

/** Distance of a face item's centre down the face from the housing's top edge. */
export function faceItemAlong(it: FaceItem): number {
  return 0.03 + it.h / 2;
}

/**
 * Point on the housing face, `along` metres down from its top edge and
 * `lift` metres off it: height above top of rail and d behind the front wall.
 */
export function facePoint(along: number, lift: number): { y: number; d: number } {
  const t = (HOUSING_TILT_DEG * Math.PI) / 180;
  return {
    y: HOUSING_TOP_M - along * Math.sin(t) + lift * Math.cos(t),
    d: HOUSING_TOP_D_M[1] + along * Math.cos(t) + lift * Math.sin(t),
  };
}

/** Raised switch block between desk and cabinets: x range, top. */
export const SWITCH_BLOCK_X_M: readonly [number, number] = [0.1, 0.36];
export const SWITCH_BLOCK_TOP_M = 2.12;

/** Cabinets on the assistant's side: 870 mm above the walkway (W235); reach back to the crew door. */
export const CABINET_X_M: readonly [number, number] = [-1.4, 0.1];
export const CABINET_TOP_M = CAB_FLOOR_M + 0.87;
export const CABINET_BACK_D_M = 1.08;

/** Driver's platform: x range, d range (ends where the crew door starts, mod). */
export const PLATFORM_X_M: readonly [number, number] = [0.1, 1.4];
export const PLATFORM_D_M: readonly [number, number] = [0.35, 1.08];
/**
 * Driver's seat: centre (x, d), cushion height and size, backrest height.
 * In front of the crew door (d ≥ 1.08 m), which stays behind the seat as in the mod.
 */
export const SEAT_AT_M: readonly [number, number] = [0.8, 0.8];
export const SEAT_HEIGHT_M = DRIVER_PLATFORM_M + 0.4;
export const SEAT_SIZE_M: readonly [number, number] = [0.48, 0.46];
export const SEAT_BACK_M = 0.7;

/** Door into the passenger room in the back wall: half width, top; windows either side. */
export const BACK_DOOR_HALF_WIDTH_M = 0.32;
export const BACK_DOOR_TOP_M = 3.0;
export const BACK_WINDOW_X_M: readonly [number, number] = [0.55, 1.25];
export const BACK_WINDOW_Y_M: readonly [number, number] = [1.95, 2.75];
