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
/**
 * Corner radii of the mask outline (front view), lower edge of the mask.
 * The top of the mask and of the black band is straight across (photo U2:
 * green top edge 3.62–3.64 m and band top 3.555 m from x = −1.0 to +1.0 m),
 * not following the roof arc, so at the sides the mask stands above the
 * roof (as on photos U3/U4).
 */
export const MASK_TOP_CORNER_M = 0.45;
export const MASK_BOTTOM_CORNER_M = 0.08;
export const MASK_BOTTOM_M = 0.95;
/** Cut-out in the lower edge of the mask around the coupler: half width, top. */
export const COUPLER_NOTCH_HALF_WIDTH_M = 0.37;
export const COUPLER_NOTCH_TOP_M = 1.11;
/** Small black slot in the mask above the coupler cut-out: half width, bottom, top. */
export const SLOT: [number, number, number] = [0.085, 1.125, 1.147];
/** Green border around the black band (sides, top), corner radius of the band. */
export const MASK_BORDER_SIDE_M = 0.078;
export const MASK_BORDER_TOP_M = 0.065;
export const BAND_CORNER_M = 0.36;

/** Windscreen between its lower frame and the divider bar. */
export const WINDSCREEN_BOTTOM_M = 2.195;
export const DIVIDER_M = 3.236;
/**
 * Destination LED behind the upper glass, and its line-colour bar. The
 * panel (unlit pixels slightly lighter than the band, photo U2) reaches
 * from x ≈ −0.70 to +0.70 m and from 3.275 to 3.50 m, wider than the text.
 */
export const FRONT_LED_WIDTH_M = 1.4;
export const FRONT_LED_BOTTOM_M = 3.275;
export const FRONT_LED_TOP_M = 3.5;
export const FRONT_LED_BAR_M = 3.302;
export const FRONT_LED_BAR_WIDTH_M = 1.08;
/**
 * Tail lamps at both ends of the LED panel, red, as tall as the panel, and
 * the gap between them and the full-colour display in the middle (TF3 mod
 * screenshots, user 14.12.2026: lamp : gap : display = 41 : 11 : 467 px of
 * the 576 px wide panel, which matches the 1.40 m measured on photo U2).
 * PLACEHOLDER(e235-tail-lamp): not yet checked on a photo of the real train.
 */
export const TAIL_LAMP_WIDTH_M = 0.1;
export const TAIL_LAMP_GAP_M = 0.025;
/** The full-colour display between the tail lamps (front view, metres). */
export const LED_DISPLAY_WIDTH_M = FRONT_LED_WIDTH_M - 2 * (TAIL_LAMP_WIDTH_M + TAIL_LAMP_GAP_M);
export const LED_DISPLAY_HEIGHT_M = FRONT_LED_TOP_M - FRONT_LED_BOTTOM_M;
/** The game hangs its LED display on this node of the cab-car models (centre, facing +z). */
export const LED_DISPLAY_NODE = 'led_display';
/** Head/tail lamps: centre height, lateral offset of the centres, size. */
export const LAMP_CENTRE_M = 3.4;
export const LAMP_OFFSET_M = 0.94;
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
 * into the front (user, after photos U3/U4): from the panel edge a face
 * slopes inwards and down to GROOVE_BOTTOM_M, from there a level step leads
 * straight forward to the flat lower part of the mask (its upper edge is
 * the bright line on photo U2). Groove depth not measured.
 */
export const PANEL_BOTTOM_M = 1.345;
export const PANEL_CORNER_M: [number, number] = [0.28, 0.17];
export const GROOVE_BOTTOM_M = 1.185;
/** Lower edge of the groove: corner half axis across (up: it meets the panel corner). */
export const GROOVE_CORNER_M = 0.34;
export const GROOVE_DEPTH_M = 0.08;

/**
 * Wipers (photo U2, magnified): three. Two park lying across the bottom of
 * the windscreen towards −x, their arms rising from pivots under the
 * windscreen to the blade centres; the third, on the driver's side (+x),
 * has its arm rising steeply towards the right-hand edge and its blade
 * standing upright along that edge (photo U4 shows it clearly, U2 the arm
 * and its end). Front view (x, y); blades ≈ 0.52–0.55 m.
 */
export interface Wiper {
  pivot: [number, number];
  tip: [number, number];
  blade: [[number, number], [number, number]];
}
export const WIPERS: Wiper[] = [
  { pivot: [0.195, 2.085], tip: [-0.479, 2.309], blade: [[-0.75, 2.31], [-0.2, 2.31]] },
  { pivot: [0.809, 2.09], tip: [0.124, 2.31], blade: [[-0.12, 2.31], [0.4, 2.31]] },
  { pivot: [0.907, 2.09], tip: [1.3, 2.72], blade: [[1.3, 2.6], [1.302, 3.12]] },
];
/** A wiper that moves: its index in WIPERS, turning +1 = counter-clockwise seen from the front. */
export interface WiperDrive {
  index: number;
  turn: 1 | -1;
}
/**
 * Which wipers move (user, 14.12.2026): the real train has a mode with only
 * the driver-side wiper (index 2, sweeping from the windscreen edge to the
 * middle, turn +1) and one with only the two lower wipers, in parallel
 * (indices 0 and 1, sweeping up, turn −1). Shown: the two lower ones.
 */
export const MOVING_WIPERS: readonly WiperDrive[] = [
  { index: 0, turn: -1 },
  { index: 1, turn: -1 },
];
/** Every wiper is its own node `wiper<index>` in the cab and cab-car models, origin at its pivot. */
export function wiperNodeName(index: number): string {
  return `wiper${index}`;
}
/** Round cap on each wiper pivot. */
export const WIPER_PIVOT_RADIUS_M = 0.02;

/**
 * Skirt (photo U2, brightened): a plate well below the mask, its top at
 * 0.652 m, lower edge 0.217 m, lower corners rounded; in the middle cut out
 * from the top around the coupler (sides chamfered). Between it and the
 * mask the coupler, its carrier and spring hangers and two stays are in
 * view. Depth and the curve of the plate in plan view not measured.
 */
export const SKIRT_TOP_M = 0.652;
export const SKIRT_BOTTOM_M = 0.217;
export const SKIRT_HALF_WIDTH_M = 1.29;
export const SKIRT_CORNER_M = 0.15;
/** Cut-out: half width at the top, half width and height of its flat bottom. */
export const SKIRT_CUT_TOP_HALF_M = 0.71;
export const SKIRT_CUT_BOTTOM: [number, number] = [0.53, 0.483];
/**
 * Coupler centre height: the usual JR value, used as the vertical scale of
 * photo U2 (not yet sourced for the E235). Coupler details: `e235Coupler.ts`.
 */
export const COUPLER_HEIGHT_M = 0.88;
