/**
 * Cab front of the 209-500 (white FRP front, like the 950番台 / E231-0),
 * measured on the user's mod screenshots (18.12.2026): a straight front
 * view (horizontal scale: body width 2.95 m; heights anchored on the side
 * stripe), close-ups of the lamps and the skirt, side and three-quarter
 * views for depths. Heights above the top of rail; x from the centre line.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

// PLACEHOLDER(s209-front): all values in this file (mod, ≈ ±3 cm; depths ≈ ±5 cm).

/**
 * The white front reaches back along the side to a vertical joint with the
 * stainless body, this far behind the foot of the front face. The face
 * leans back: its top (FACE_TOP_M) stands FACE_LEAN_M behind its foot.
 */
export const MASK_DEPTH_M = 0.4;
export const FACE_LEAN_M = 0.2;
export const FACE_TOP_M = 3.6;
/** Vertical front corners rounded in plan view; front outline inset from the body (sides, top). */
export const FACE_CORNER_M = 0.1;
export const FACE_TOP_INSET_M = 0.1;
/** Top corners of the front outline (front view). */
export const FACE_TOP_CORNER_M = 0.3;

/** Black glazed field: half width, bottom, top, corner radii (bottom, top). */
export const GLAZING = { halfWidth: 1.34, bottom: 1.95, top: 3.51, rBottom: 0.1, rTop: 0.2 };
/** Windscreen inside it; band with the run-number and destination displays above. */
export const WINDSCREEN = { halfWidth: 1.3, bottom: 2.22, top: 3.08 };
export const UPPER_GLASS = { halfWidth: 1.26, bottom: 3.14, top: 3.47, rTop: 0.16 };
/** LED displays behind the upper glass (x0, x1, bottom, top): run number (left), destination. */
export const RUN_NUMBER_DISPLAY: readonly [number, number, number, number] = [-1.07, -0.62, 3.29, 3.43];
export const DESTINATION_DISPLAY: readonly [number, number, number, number] = [-0.41, 0.43, 3.24, 3.48];
/** Two wipers parked along the bottom of the windscreen: blade ends (x, y). */
export const WIPER_BLADES: readonly (readonly [[number, number], [number, number]])[] = [
  [
    [-0.62, 2.31],
    [-0.06, 2.25],
  ],
  [
    [0.13, 2.31],
    [0.72, 2.25],
  ],
];

/** Orange band across the front (ja: the front carries the orange only). */
export const FRONT_BAND_M: readonly [number, number] = [1.52, 1.85];
/** Black lamp panel: half width, bottom, top. */
export const LAMP_PANEL = { halfWidth: 1.3, bottom: 1.2, top: 1.49 };
/** Lamp units: frame round each pair, headlight (inner), tail lamp (outer): centre x, width, height. */
export const LAMP_FRAME = { x0: 0.55, x1: 1.2, bottom: 1.23, top: 1.46 };
export const HEADLIGHT = { x: 0.71, width: 0.2, height: 0.16 };
export const TAIL_LAMP = { x: 0.99, width: 0.22, height: 0.13 };
export const LAMP_Y_M = 1.345;
export const LAMP_RECESS_M = 0.05;
/** Slots in the white face under the panel: long one (half width, y), short one under it. */
export const FACE_SLOT = { halfWidth: 0.91, y: 1.15, height: 0.025 };
export const FACE_SLOT_SHORT = { halfWidth: 0.125, y: 1.07, height: 0.02 };

/**
 * Skirt (排障器, large type with a point, fitted from 2009): top at the sides,
 * cut-out round the coupler (half widths at top and bottom, bottom of the
 * cut-out), lower edge at the ends and in the middle, half width; in plan
 * a shallow V, its point SKIRT_AHEAD_M before the foot of the face.
 */
export const SKIRT = {
  top: 0.75,
  cutTopHalf: 0.47,
  cutBottomHalf: 0.3,
  cutBottom: 0.55,
  bottomEnds: 0.32,
  bottomMiddle: 0.2,
  halfWidth: 1.2,
  ahead: 0.15,
  sweep: 0.22,
  thickness: 0.06,
};

/** Roof antennas near the front (mod top view): a short post and a blade, x (+ = left) and distance behind the face top. */
export const CAB_ANTENNAS = {
  post: { x: 0.55, fromFront: 0.45, radius: 0.04, height: 0.12 },
  blade: { x: -0.3, fromFront: 0.95, length: 0.16, width: 0.05, height: 0.2 },
};
