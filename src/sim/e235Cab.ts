/**
 * Driver's cab of the E235-0 (both cab cars alike). Room, desk, seat and
 * cabinets follow the TF3 mod (user decision 14.12.2026: shapes and places
 * as in the mod, proportions sensible); the instruments follow real E235
 * data (three screens, docs/E235_DIMENSIONS.md) and come in the next step.
 * Heights above the top of rail; `fromFace` = metres behind the front face of
 * the body; x from the centre line, +x = left in the direction of travel
 * (driver's side).
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

import { FLOOR_HEIGHT_M } from './e235Body.ts';

// PLACEHOLDER(e235-cab): all values in this file unless a source is named.

/**
 * Walkway floor at the floor height of the car (1.13 m): the crew doors
 * start at 1.14 m on the outside (e235Side.ts), and the desk then sits just
 * under the windscreen as in the mod.
 */
export const CAB_FLOOR_M = FLOOR_HEIGHT_M;
/** Raised driver's platform under desk and seat (0.3 m above the walkway, mod). */
export const DRIVER_PLATFORM_M = CAB_FLOOR_M + 0.3;
/** Inside of the front wall, the back wall, side walls and the flat ceiling. */
export const CAB_FRONT_FROM_FACE_M = 0.12;
export const CAB_BACK_FROM_FACE_M = 2.15;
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

/** Driver's desk across the left part: x range, dashboard top under the windscreen. */
export const DESK_X_M: readonly [number, number] = [-0.3, 1.4];
export const DASHBOARD_M = 2.18;
/** Work surface (0.73 m above the platform, a usual desk height): height, front lip distance behind the front wall. */
export const DESK_SURFACE_M = DRIVER_PLATFORM_M + 0.73;
export const DESK_LIP_M = 1.0;
/**
 * Screen panel above the work surface, inclined 50° from the horizontal
 * (W235; E233: 65°); its top (hood) at 1 410 mm above the walkway (W235:
 * height of the desk equipment, so a 150 cm conductor sees over it).
 */
export const SCREEN_TILT_DEG = 50;
export const SCREEN_HOOD_M = CAB_FLOOR_M + 1.41;
/** Hood edge behind the front wall. */
export const SCREEN_HOOD_FROM_FRONT_M = 0.45;
/**
 * Three screens (real E235: glass cockpit with three screens, W235/W233):
 * centre x, width, height along the panel. Sizes after the mod (screen
 * against desk width), not measured.
 */
export const SCREENS: readonly { x: number; w: number; h: number }[] = [
  { x: 0.9, w: 0.24, h: 0.18 },
  { x: 0.5, w: 0.3, h: 0.22 },
  { x: 0.1, w: 0.24, h: 0.18 },
];
/** Black screen panel: x range (narrower than the desk, mod). */
export const SCREEN_PANEL_X_M: readonly [number, number] = [-0.12, 1.12];

/** Cabinets on the assistant's side: 870 mm above the walkway (W235); reach back to the crew door. */
export const CABINET_TOP_M = CAB_FLOOR_M + 0.87;
export const CABINET_BACK_FROM_FACE_M = 1.2;

/** Driver's platform: x range, from/to behind the front wall. */
export const PLATFORM_X_M: readonly [number, number] = [-0.3, 0.95];
export const PLATFORM_Z_M: readonly [number, number] = [0.55, 1.75];
/** Driver's seat: centre (x, behind the front wall), cushion height and size. */
export const SEAT_AT_M: readonly [number, number] = [0.35, 1.3];
export const SEAT_HEIGHT_M = DRIVER_PLATFORM_M + 0.47;
export const SEAT_SIZE_M: readonly [number, number] = [0.5, 0.48];
export const SEAT_BACK_M = 0.62;

/** Door into the passenger room in the back wall: half width, top; windows either side. */
export const BACK_DOOR_HALF_WIDTH_M = 0.32;
export const BACK_DOOR_TOP_M = 3.0;
export const BACK_WINDOW_X_M: readonly [number, number] = [0.5, 1.22];
export const BACK_WINDOW_Y_M: readonly [number, number] = [1.85, 2.65];
