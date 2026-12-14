/**
 * Driver's cab of the E235-0 (both cab cars alike). Room, desk and seat
 * follow two photos of the real cab the user sent on 14.12.2026 (R1: from
 * behind the driver, R2: from the right rear; docs/E235_DIMENSIONS.md);
 * where they show nothing (back wall, ceiling behind), the TF3 mod.
 * Heights above the top of rail; `fromFace` = metres behind the front face of
 * the body; x from the centre line, +x = left in the direction of travel
 * (driver's side).
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

import { FLOOR_HEIGHT_M } from './e235Body.ts';
import { DIVIDER_M } from './e235Front.ts';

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

/**
 * Desk across the whole width (photos R1/R2, real cab クハE234-17/-22): one
 * black instrument console under the windscreen, a grey work surface in
 * front of it, grey cabinets below; knee space only under the driver.
 * x range, dashboard top under the windscreen.
 */
export const DESK_X_M: readonly [number, number] = [-1.32, 1.4];
export const KNEE_X_M: readonly [number, number] = [0.45, 1.22];
export const DASHBOARD_M = 2.18;
/** Work surface (0.73 m above the platform, a usual desk height): height, front lip distance behind the front wall. */
export const DESK_SURFACE_M = DRIVER_PLATFORM_M + 0.73;
export const DESK_LIP_M = 0.95;
/**
 * Instrument face of the console, inclined 50° from the horizontal
 * (W235; E233: 65°). Its top (hood) is the lower edge of the windscreen as
 * seen from inside: on photo R1 the visible windscreen is 3.2 times as wide
 * as high, i.e. 0.8 m high under the overhead box (W235 gives 1 410 mm for
 * the desk equipment, which with the floor here would be 2.54 m; reference
 * level unclear).
 */
export const SCREEN_TILT_DEG = 50;
export const SCREEN_HOOD_M = DIVIDER_M - 0.8;
/** Hood edge behind the front wall. */
export const SCREEN_HOOD_FROM_FRONT_M = 0.45;

export type ConsoleItemKind = 'screen' | 'panel' | 'switches';
/**
 * Items on the console face, left to right as the driver sees them (photo
 * R2): gauge screen (two round dials), main screen, panel with the red ring,
 * switch panel, the large screen on the assistant's side. Centre x, width,
 * height along the face; sizes from the photos (≈ ±3 cm, desk width as scale).
 */
export const CONSOLE_ITEMS: readonly { kind: ConsoleItemKind; x: number; w: number; h: number }[] = [
  { kind: 'screen', x: 1.03, w: 0.26, h: 0.17 },
  { kind: 'screen', x: 0.66, w: 0.3, h: 0.19 },
  { kind: 'panel', x: 0.36, w: 0.13, h: 0.18 },
  { kind: 'switches', x: -0.08, w: 0.32, h: 0.16 },
  { kind: 'screen', x: -0.72, w: 0.38, h: 0.25 },
];

/** Driver's platform: x range, from/to behind the front wall. */
export const PLATFORM_X_M: readonly [number, number] = [0.45, 1.4];
export const PLATFORM_Z_M: readonly [number, number] = [0.55, 1.5];
/** Driver's seat (next to the left wall, photo R2): centre (x, behind the front wall), cushion height and size. */
export const SEAT_AT_M: readonly [number, number] = [0.85, 1.1];
export const SEAT_HEIGHT_M = DRIVER_PLATFORM_M + 0.47;
export const SEAT_SIZE_M: readonly [number, number] = [0.5, 0.48];
export const SEAT_BACK_M = 0.62;

/** Door into the passenger room in the back wall: half width, top; windows either side. */
export const BACK_DOOR_HALF_WIDTH_M = 0.32;
export const BACK_DOOR_TOP_M = 3.0;
export const BACK_WINDOW_X_M: readonly [number, number] = [0.5, 1.22];
export const BACK_WINDOW_Y_M: readonly [number, number] = [1.85, 2.65];
