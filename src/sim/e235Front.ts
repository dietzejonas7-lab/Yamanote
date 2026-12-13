/**
 * Front of the E235-0 cab car. Measured on a near-frontal photo taken with
 * a long lens (photo U2 in docs/E235_DIMENSIONS.md): horizontal scale from
 * the width of the green front (= body width 2.95 m; the mask is flush with
 * the car sides, photo U1), vertical scale from the roof top 3.62 m and the
 * coupler centre 0.88 m; both scales agree within 0.3 %. ≈ ±3 cm.
 * The depth of the front (how far parts stand out) is not measured.
 * Heights above the top of rail; x from the centre line.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

// PLACEHOLDER(e235-front-geometry): all values in this file.

/**
 * The green mask covers the last MASK_DEPTH_M of the car (photo C4: green
 * 0.17 m along the side); there the body section turns into the rounder
 * outline of the front.
 */
export const MASK_DEPTH_M = 0.17;
/** Rounded vertical edges of the front (plan view; not measured). */
export const MASK_EDGE_RADIUS_M = 0.04;
/** Corner radii of the mask outline (front view), lower edge of the mask. */
export const MASK_TOP_CORNER_M = 0.36;
export const MASK_BOTTOM_CORNER_M = 0.08;
export const MASK_BOTTOM_M = 0.95;
/** Cut-out in the lower edge of the mask around the coupler: half width, top. */
export const COUPLER_NOTCH_HALF_WIDTH_M = 0.37;
export const COUPLER_NOTCH_TOP_M = 1.097;
/** Green border around the black band (sides, top), corner radius of the band. */
export const MASK_BORDER_SIDE_M = 0.078;
export const MASK_BORDER_TOP_M = 0.068;
export const BAND_CORNER_M = 0.3;

/** Windscreen between its lower frame and the divider bar. */
export const WINDSCREEN_BOTTOM_M = 2.195;
export const DIVIDER_M = 3.236;
/** Destination LED behind the upper glass, and its line-colour bar. */
export const FRONT_LED_WIDTH_M = 1.12;
export const FRONT_LED_BOTTOM_M = 3.28;
export const FRONT_LED_TOP_M = 3.45;
export const FRONT_LED_BAR_M = 3.302;
export const FRONT_LED_BAR_WIDTH_M = 1.08;
/** Head/tail lamps: centre height, lateral offset of the centres, size. */
export const LAMP_CENTRE_M = 3.405;
export const LAMP_OFFSET_M = 0.944;
export const LAMP_WIDTH_M = 0.155;
export const LAMP_HEIGHT_M = 0.09;

/**
 * Halftone below the black band: square dots on a staggered grid, 16 rows;
 * green dots on black growing downwards, then black dots on green shrinking.
 */
export const HALFTONE_TOP_ROW_M = 1.937;
export const HALFTONE_BOTTOM_ROW_M = 1.462;
export const HALFTONE_ROWS = 16;
export const HALFTONE_PITCH_M = 0.0585;

/**
 * The panel with the band and the halftone ends here, its lower corners
 * rounded as quarter ellipses (half axes across, up). Below it a groove runs
 * into the front (user: it goes in, not out): a shadowed wall at the back,
 * then a face sloping forward again to GROOVE_BOTTOM_M; under it the flat
 * lower part of the mask. Groove depth not measured.
 */
export const PANEL_BOTTOM_M = 1.345;
export const PANEL_CORNER_M: [number, number] = [0.28, 0.17];
export const GROOVE_WALL_M = 0.04;
export const GROOVE_BOTTOM_M = 1.185;
/** Lower edge of the groove: corner half axis across (up: it meets the panel corner). */
export const GROOVE_CORNER_M = 0.34;
export const GROOVE_DEPTH_M = 0.08;

/** Wipers, both parked to the −x side: pivot and tip of each arm (x, y). */
export const WIPER_ARMS: [[number, number], [number, number]][] = [
  [
    [0.2, 2.08],
    [-0.19, 2.21],
  ],
  [
    [0.81, 2.08],
    [0.42, 2.24],
  ],
];

/** Skirt: lower edge, its width there, chamfer of the lower corners. */
export const SKIRT_BOTTOM_M = 0.22;
export const SKIRT_BOTTOM_WIDTH_M = 2.68;
export const SKIRT_CHAMFER_M = 0.1;
/** Cut-out for the coupler: edge at the sides (x, y), flat bottom (x, y). */
export const SKIRT_CUT_SIDE: [number, number] = [0.6, 0.66];
export const SKIRT_CUT_BOTTOM: [number, number] = [0.51, 0.48];
/**
 * Coupler centre height: the usual JR value, used as the vertical scale of
 * photo U2 (not yet sourced for the E235); head width and height.
 */
export const COUPLER_HEIGHT_M = 0.88;
export const COUPLER_HEAD_WIDTH_M = 0.45;
export const COUPLER_HEAD_HEIGHT_M = 0.29;
